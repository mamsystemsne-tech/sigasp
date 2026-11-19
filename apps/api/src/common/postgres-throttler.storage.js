'use strict';

const { Inject, Injectable, Logger } = require('@nestjs/common');
const { createHash } = require('node:crypto');
const { KNEX } = require('../database/database.constants');

const CLEANUP_INTERVAL_MS = 60_000;
const CLEANUP_BATCH_SIZE = 5000;
const MAX_TIMEOUT_MS = 2_147_483_647;

class PostgresThrottlerStorage {
  constructor(db) {
    this.db = db;
    this.logger = new Logger(PostgresThrottlerStorage.name);
    this.cleanupRunning = false;
    this.cleanupTimer = null;
  }

  async increment(key, ttl, limit, blockDuration, throttlerName) {
    if (typeof key !== 'string' || typeof throttlerName !== 'string'
      || throttlerName.length < 1 || throttlerName.length > 80
      || !Number.isSafeInteger(ttl) || ttl < 1 || ttl > MAX_TIMEOUT_MS
      || !Number.isSafeInteger(limit) || limit < 1 || limit >= Number.MAX_SAFE_INTEGER
      || !Number.isSafeInteger(blockDuration) || blockDuration < 1 || blockDuration > MAX_TIMEOUT_MS) {
      throw new TypeError('Invalid shared throttler counter parameters');
    }

    const trackerHash = createHash('sha256').update(key).digest('hex');
    const result = await this.db.raw(
      'SELECT * FROM increment_http_rate_limit_counter(?, ?, ?, ?, ?)',
      [throttlerName, trackerHash, ttl, limit, blockDuration],
    );

    if (result.rows.length !== 1) {
      throw new Error('Shared throttler counter did not return an updated row');
    }

    const row = result.rows[0];
    return {
      totalHits: Number(row.total_hits),
      timeToExpire: row.timeToExpire,
      isBlocked: row.isBlocked,
      timeToBlockExpire: row.timeToBlockExpire,
    };
  }

  onModuleInit() {
    this.cleanupTimer = setInterval(() => {
      if (this.cleanupRunning) return;
      this.cleanupRunning = true;
      this.cleanupExpired()
        .catch((error) => {
          this.logger.error('Failed to clean expired shared HTTP rate-limit counters', error.stack);
        })
        .finally(() => {
          this.cleanupRunning = false;
        });
    }, CLEANUP_INTERVAL_MS);
    this.cleanupTimer.unref();
  }

  onApplicationShutdown() {
    if (this.cleanupTimer) clearInterval(this.cleanupTimer);
  }

  async cleanupExpired() {
    await this.db.raw(`
      DELETE FROM http_rate_limit_counters AS counters
      USING (
        SELECT ctid
        FROM http_rate_limit_counters
        WHERE window_expires_at <= clock_timestamp()
          AND (blocked_until IS NULL OR blocked_until <= clock_timestamp())
        ORDER BY window_expires_at
        LIMIT ?
        FOR UPDATE SKIP LOCKED
      ) AS expired
      WHERE counters.ctid = expired.ctid
    `, [CLEANUP_BATCH_SIZE]);
  }
}

Inject(KNEX)(PostgresThrottlerStorage, undefined, 0);
Injectable()(PostgresThrottlerStorage);

module.exports = { PostgresThrottlerStorage };
