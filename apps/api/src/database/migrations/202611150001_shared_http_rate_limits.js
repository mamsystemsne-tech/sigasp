'use strict';

function getRuntimeRole() {
  const runtimeRole = process.env.DATABASE_USER;
  if (!runtimeRole) {
    throw new Error('DATABASE_USER is required to grant shared rate-limit access');
  }
  return runtimeRole;
}

exports.up = async function up(knex) {
  const runtimeRole = getRuntimeRole();

  await knex.raw(`
    CREATE FUNCTION prune_http_rate_limit_hits(hits timestamptz[], cutoff timestamptz)
    RETURNS timestamptz[]
    LANGUAGE sql
    IMMUTABLE
    AS $$
      SELECT COALESCE(array_agg(hit_at ORDER BY hit_at), ARRAY[]::timestamptz[])
      FROM unnest(hits) AS timestamps(hit_at)
      WHERE hit_at > cutoff
    $$
  `);

  await knex.schema.createTable('http_rate_limit_counters', (table) => {
    table.string('throttler_name', 80).notNullable();
    table.string('tracker_hash', 64).notNullable();
    table.bigInteger('total_hits').notNullable();
    table.specificType('hit_timestamps', 'timestamptz[]').notNullable()
      .defaultTo(knex.raw('ARRAY[]::timestamptz[]'));
    table.timestamp('window_expires_at', { useTz: true }).notNullable();
    table.timestamp('blocked_until', { useTz: true }).nullable();
    table.timestamp('updated_at', { useTz: true }).notNullable();
    table.primary(['throttler_name', 'tracker_hash']);
    table.index(['window_expires_at', 'blocked_until']);
  });

  await knex.raw(`
    CREATE FUNCTION increment_http_rate_limit_counter(
      p_throttler_name text,
      p_tracker_hash text,
      p_ttl_ms integer,
      p_limit bigint,
      p_block_duration_ms integer
    )
    RETURNS TABLE (
      total_hits bigint,
      "timeToExpire" integer,
      "isBlocked" boolean,
      "timeToBlockExpire" integer
    )
    LANGUAGE plpgsql
    AS $$
    DECLARE
      counter http_rate_limit_counters%ROWTYPE;
      request_time timestamptz;
      recent_hits timestamptz[];
      is_currently_blocked boolean;
    BEGIN
      INSERT INTO http_rate_limit_counters (
        throttler_name,
        tracker_hash,
        total_hits,
        hit_timestamps,
        window_expires_at,
        updated_at
      )
      VALUES (
        p_throttler_name,
        p_tracker_hash,
        0,
        ARRAY[]::timestamptz[],
        clock_timestamp() + (p_ttl_ms * INTERVAL '1 millisecond'),
        clock_timestamp()
      )
      ON CONFLICT (throttler_name, tracker_hash) DO NOTHING;

      SELECT counters.*
      INTO counter
      FROM http_rate_limit_counters AS counters
      WHERE counters.throttler_name = p_throttler_name
        AND counters.tracker_hash = p_tracker_hash
      FOR UPDATE;

      request_time := clock_timestamp();
      is_currently_blocked := COALESCE(counter.blocked_until > request_time, false);

      IF is_currently_blocked THEN
        recent_hits := counter.hit_timestamps;
      ELSIF counter.blocked_until IS NOT NULL THEN
        recent_hits := ARRAY[request_time];
      ELSE
        recent_hits := array_append(
          prune_http_rate_limit_hits(
            counter.hit_timestamps,
            request_time - (p_ttl_ms * INTERVAL '1 millisecond')
          ),
          request_time
        );
      END IF;

      counter.total_hits := cardinality(recent_hits);
      IF is_currently_blocked THEN
        NULL;
      ELSIF counter.blocked_until IS NOT NULL THEN
        counter.blocked_until := NULL;
      ELSIF counter.total_hits > p_limit THEN
        counter.blocked_until := request_time + (p_block_duration_ms * INTERVAL '1 millisecond');
      ELSE
        counter.blocked_until := NULL;
      END IF;

      IF NOT is_currently_blocked THEN
        counter.hit_timestamps := recent_hits;
        SELECT MIN(hit_at) + (p_ttl_ms * INTERVAL '1 millisecond')
        INTO counter.window_expires_at
        FROM unnest(recent_hits) AS timestamps(hit_at);
      END IF;
      counter.updated_at := request_time;

      UPDATE http_rate_limit_counters
      SET total_hits = counter.total_hits,
          hit_timestamps = counter.hit_timestamps,
          window_expires_at = counter.window_expires_at,
          blocked_until = counter.blocked_until,
          updated_at = counter.updated_at
      WHERE http_rate_limit_counters.throttler_name = p_throttler_name
        AND http_rate_limit_counters.tracker_hash = p_tracker_hash;

      RETURN QUERY
      SELECT
        counter.total_hits,
        GREATEST(0, CEIL(EXTRACT(EPOCH FROM (counter.window_expires_at - request_time)) * 1000))::integer,
        COALESCE(is_currently_blocked OR counter.blocked_until > request_time, false),
        GREATEST(0, CEIL(EXTRACT(EPOCH FROM (counter.blocked_until - request_time)) * 1000))::integer;
    END
    $$
  `);

  await knex.raw('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ?? TO ??', [
    'http_rate_limit_counters',
    runtimeRole,
  ]);
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('http_rate_limit_counters');
  await knex.raw('DROP FUNCTION IF EXISTS increment_http_rate_limit_counter(text, text, integer, bigint, integer)');
  await knex.raw('DROP FUNCTION IF EXISTS prune_http_rate_limit_hits(timestamptz[], timestamptz)');
};
