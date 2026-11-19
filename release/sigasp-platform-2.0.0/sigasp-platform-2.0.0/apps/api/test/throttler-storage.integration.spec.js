'use strict';

const knexFactory = require('knex');
const { randomUUID, createHash } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { PostgresThrottlerStorage } = require('../src/common/postgres-throttler.storage');

const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL shared throttler storage', () => {
  let migrationDb;
  let runtimeDb;
  let firstReplica;
  let secondReplica;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    await migrationDb.migrate.latest();
    runtimeDb = knexFactory(createKnexEnvironments(parseEnvironment(process.env), 'runtime').test);
    firstReplica = new PostgresThrottlerStorage(runtimeDb);
    secondReplica = new PostgresThrottlerStorage(runtimeDb);
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  it('shares counters and blocking state between storage instances', async () => {
    const throttlerName = `shared-${randomUUID()}`;
    const key = randomUUID();
    const first = await firstReplica.increment(key, 60_000, 2, 60_000, throttlerName);
    const second = await secondReplica.increment(key, 60_000, 2, 60_000, throttlerName);
    const blocked = await firstReplica.increment(key, 60_000, 2, 60_000, throttlerName);
    const repeatedBlock = await secondReplica.increment(key, 60_000, 2, 60_000, throttlerName);

    expect(first).toMatchObject({ totalHits: 1, isBlocked: false });
    expect(second).toMatchObject({ totalHits: 2, isBlocked: false });
    expect(blocked).toMatchObject({ totalHits: 3, isBlocked: true });
    expect(repeatedBlock).toMatchObject({ totalHits: 3, isBlocked: true });
    expect(repeatedBlock.timeToBlockExpire).toBeGreaterThan(0);
    expect(await runtimeDb('http_rate_limit_counters')
      .where({ throttler_name: throttlerName }).count('* as count').first())
      .toMatchObject({ count: '1' });
  });

  it('atomically enforces the limit for concurrent requests across instances', async () => {
    const throttlerName = `concurrent-${randomUUID()}`;
    const key = randomUUID();
    const attempts = await Promise.all(Array.from({ length: 30 }, (_, index) => (
      (index % 2 ? firstReplica : secondReplica)
        .increment(key, 60_000, 10, 60_000, throttlerName)
    )));

    expect(attempts.filter((attempt) => !attempt.isBlocked)).toHaveLength(10);
    expect(attempts.filter((attempt) => attempt.isBlocked)).toHaveLength(20);
    expect(Math.max(...attempts.map((attempt) => attempt.totalHits))).toBe(11);
  });

  it('resets a counter after its window and block have expired', async () => {
    const throttlerName = `expiry-${randomUUID()}`;
    const key = randomUUID();
    const trackerHash = createHash('sha256').update(key).digest('hex');
    await firstReplica.increment(key, 60_000, 1, 60_000, throttlerName);
    await firstReplica.increment(key, 60_000, 1, 60_000, throttlerName);
    await runtimeDb('http_rate_limit_counters')
      .where({ throttler_name: throttlerName, tracker_hash: trackerHash })
      .update({
        window_expires_at: runtimeDb.raw("clock_timestamp() - INTERVAL '1 second'"),
        blocked_until: runtimeDb.raw("clock_timestamp() - INTERVAL '1 second'"),
        hit_timestamps: runtimeDb.raw("ARRAY[clock_timestamp() - INTERVAL '1 second']::timestamptz[]"),
      });

    const reset = await secondReplica.increment(key, 60_000, 1, 60_000, throttlerName);

    expect(reset).toMatchObject({ totalHits: 1, isBlocked: false });
  });

  it('expires individual hits inside a still-active sliding window', async () => {
    const throttlerName = `sliding-${randomUUID()}`;
    const key = randomUUID();
    const trackerHash = createHash('sha256').update(key).digest('hex');
    await firstReplica.increment(key, 60_000, 2, 60_000, throttlerName);
    await firstReplica.increment(key, 60_000, 2, 60_000, throttlerName);
    await runtimeDb('http_rate_limit_counters')
      .where({ throttler_name: throttlerName, tracker_hash: trackerHash })
      .update({
        hit_timestamps: runtimeDb.raw(
          "ARRAY[clock_timestamp() - INTERVAL '2 seconds', clock_timestamp() - INTERVAL '500 milliseconds']::timestamptz[]",
        ),
        window_expires_at: runtimeDb.raw("clock_timestamp() - INTERVAL '1 second'"),
      });

    const afterFirstHitExpires = await secondReplica.increment(key, 1000, 2, 1000, throttlerName);

    expect(afterFirstHitExpires).toMatchObject({ totalHits: 2, isBlocked: false });
  });

  it('removes expired rows without deleting active windows', async () => {
    const throttlerName = `cleanup-${randomUUID()}`;
    const expiredHash = createHash('sha256').update(randomUUID()).digest('hex');
    const activeHash = createHash('sha256').update(randomUUID()).digest('hex');
    await runtimeDb('http_rate_limit_counters').insert([
      {
        throttler_name: throttlerName,
        tracker_hash: expiredHash,
        total_hits: 1,
        window_expires_at: runtimeDb.raw("clock_timestamp() - INTERVAL '1 second'"),
        updated_at: runtimeDb.fn.now(),
      },
      {
        throttler_name: throttlerName,
        tracker_hash: activeHash,
        total_hits: 1,
        window_expires_at: runtimeDb.raw("clock_timestamp() + INTERVAL '1 minute'"),
        updated_at: runtimeDb.fn.now(),
      },
    ]);

    await firstReplica.cleanupExpired();

    await expect(runtimeDb('http_rate_limit_counters')
      .where({ throttler_name: throttlerName, tracker_hash: expiredHash }).first())
      .resolves.toBeUndefined();
    await expect(runtimeDb('http_rate_limit_counters')
      .where({ throttler_name: throttlerName, tracker_hash: activeHash }).first())
      .resolves.toBeDefined();
  });
});
