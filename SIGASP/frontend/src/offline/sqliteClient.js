import initSqlJs from "sql.js/dist/sql-wasm-browser.js";
import sqlWasmUrl from "sql.js/dist/sql-wasm.wasm?url";

const DB_KEY_PREFIX = "sigasp-sqlite-dump";
const AUTH_STORAGE_KEY = "sigasp-auth";
const DEFAULT_ORIGIN_NODE = "sigasp-web-node";
const RETRY_BASE_MS = 15000;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;

let dbPromise;
let activeDbKey;

async function getSql() {
  return initSqlJs({
    locateFile: () => sqlWasmUrl
  });
}

function getAuthSnapshot() {
  if (typeof localStorage === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    return parsed?.state?.user || null;
  } catch {
    return null;
  }
}

function resolveDbKey() {
  const user = getAuthSnapshot();
  const organizationId = user?.organizationId ?? user?.organization_id ?? "anonymous";
  const userId = user?.id ?? "guest";

  return `${DB_KEY_PREFIX}:${organizationId}:${userId}`;
}

function getSessionContext() {
  const user = getAuthSnapshot();

  return {
    organizationId: user?.organizationId ?? user?.organization_id ?? null,
    userId: user?.id ?? null
  };
}

function resolveRecordId(payload, metadata = {}) {
  if (metadata.recordId !== undefined && metadata.recordId !== null) {
    return Number(metadata.recordId);
  }

  if (payload?.id !== undefined && payload?.id !== null) {
    return Number(payload.id);
  }

  if (payload?.recordId !== undefined && payload?.recordId !== null) {
    return Number(payload.recordId);
  }

  return null;
}

async function ensureColumn(db, tableName, columnName, definition) {
  const result = db.exec(`PRAGMA table_info(${tableName})`);
  const columns = result[0]?.values?.map((row) => row[1]) || [];

  if (!columns.includes(columnName)) {
    db.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

async function getDb() {
  const dbKey = resolveDbKey();

  if (activeDbKey && activeDbKey !== dbKey) {
    dbPromise = null;
  }

  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await getSql();
      const existing = localStorage.getItem(dbKey);
      const db = existing ? new SQL.Database(Uint8Array.from(JSON.parse(existing))) : new SQL.Database();

      db.run(`
        CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, sku TEXT, name TEXT, description TEXT, unit TEXT, unit_price REAL, reorder_level INTEGER, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS suppliers (id INTEGER PRIMARY KEY, code TEXT, name TEXT, email TEXT, phone TEXT, address TEXT, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS stock_entries (id INTEGER PRIMARY KEY, product_id INTEGER, operation TEXT, quantity INTEGER, reference_code TEXT, reason TEXT, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS purchases (id INTEGER PRIMARY KEY, reference TEXT, supplier_id INTEGER, status TEXT, expected_date TEXT, notes TEXT, total_amount REAL, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY, reference TEXT, purchase_id INTEGER, amount REAL, method TEXT, status TEXT, paid_at TEXT, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS sync_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          table_name TEXT NOT NULL,
          operation TEXT NOT NULL,
          payload TEXT NOT NULL,
          synced INTEGER NOT NULL DEFAULT 0
        );
      `);

      await ensureColumn(db, "products", "product_code", "TEXT");
      await ensureColumn(db, "products", "category_code", "TEXT");
      await ensureColumn(db, "products", "product_type_code", "TEXT");
      await ensureColumn(db, "products", "unit_of_measure", "TEXT");
      await ensureColumn(db, "products", "who_family", "TEXT");
      await ensureColumn(db, "products", "manufacturer_id", "INTEGER");
      await ensureColumn(db, "products", "quality_category", "TEXT");
      await ensureColumn(db, "products", "metadata", "TEXT");
      await ensureColumn(db, "products", "dosage", "TEXT");
      await ensureColumn(db, "products", "pharmaceutical_form", "TEXT");
      await ensureColumn(db, "products", "barcode", "TEXT");
      await ensureColumn(db, "products", "gtin", "TEXT");
      await ensureColumn(db, "products", "batch_tracking", "INTEGER NOT NULL DEFAULT 0");
      await ensureColumn(db, "products", "expiry_tracking", "INTEGER NOT NULL DEFAULT 0");
      await ensureColumn(db, "products", "cold_chain_required", "INTEGER NOT NULL DEFAULT 0");
      await ensureColumn(db, "products", "narcotic_controlled", "INTEGER NOT NULL DEFAULT 0");
      await ensureColumn(db, "products", "min_stock_level", "INTEGER NOT NULL DEFAULT 0");
      await ensureColumn(db, "products", "max_stock_level", "INTEGER NOT NULL DEFAULT 0");

      await ensureColumn(db, "sync_queue", "status", "TEXT NOT NULL DEFAULT 'pending'");
      await ensureColumn(db, "sync_queue", "retry_count", "INTEGER NOT NULL DEFAULT 0");
      await ensureColumn(db, "sync_queue", "last_error", "TEXT");
      await ensureColumn(db, "sync_queue", "last_attempt_at", "TEXT");
      await ensureColumn(db, "sync_queue", "next_retry_at", "TEXT");
      await ensureColumn(db, "sync_queue", "updated_at", "TEXT");
      await ensureColumn(db, "sync_queue", "record_id", "INTEGER");
      await ensureColumn(db, "sync_queue", "organization_id", "INTEGER");
      await ensureColumn(db, "sync_queue", "user_id", "INTEGER");
      await ensureColumn(db, "sync_queue", "queued_at", "TEXT");

      db.run(`
        UPDATE sync_queue
        SET status = COALESCE(status, CASE WHEN synced = 1 THEN 'synced' ELSE 'pending' END),
            retry_count = COALESCE(retry_count, 0),
            updated_at = COALESCE(updated_at, datetime('now')),
            queued_at = COALESCE(queued_at, updated_at, datetime('now'))
      `);

      return db;
    })();
    activeDbKey = dbKey;
  }

  return dbPromise;
}

async function persistDb() {
  const db = await getDb();
  localStorage.setItem(activeDbKey || resolveDbKey(), JSON.stringify(Array.from(db.export())));
}

function nowIso() {
  return new Date().toISOString();
}

function computeNextRetryAt(retryCount) {
  const delay = Math.min(RETRY_BASE_MS * 2 ** Math.max(retryCount - 1, 0), MAX_RETRY_DELAY_MS);
  return new Date(Date.now() + delay).toISOString();
}

export async function queueChange(tableName, operation, payload, metadata = {}) {
  const db = await getDb();
  const sessionContext = getSessionContext();
  const queuedAt = nowIso();
  const recordId = resolveRecordId(payload, metadata);
  const stmt = db.prepare(`
    INSERT INTO sync_queue (
      table_name,
      operation,
      payload,
      record_id,
      organization_id,
      user_id,
      synced,
      status,
      retry_count,
      last_error,
      last_attempt_at,
      next_retry_at,
      queued_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 0, 'pending', 0, NULL, NULL, NULL, ?, ?)
  `);
  stmt.run([
    tableName,
    operation,
    JSON.stringify(payload),
    recordId,
    sessionContext.organizationId,
    sessionContext.userId,
    queuedAt,
    queuedAt
  ]);
  stmt.free();
  await persistDb();
}

export async function getPendingChanges(originNode = DEFAULT_ORIGIN_NODE) {
  const db = await getDb();
  const currentTime = nowIso();
  const result = db.exec(`
    SELECT
      id,
      table_name,
      operation,
      payload,
      record_id,
      organization_id,
      user_id,
      queued_at,
      updated_at,
      retry_count,
      status,
      next_retry_at
    FROM sync_queue
    WHERE synced = 0
      AND status != 'conflict'
      AND (next_retry_at IS NULL OR next_retry_at <= '${currentTime}')
    ORDER BY id ASC
  `);

  if (!result.length) {
    return [];
  }

  return result[0].values.map(
    ([
      id,
      tableName,
      operation,
      payload,
      recordId,
      organizationId,
      userId,
      queuedAt,
      updatedAt,
      retryCount,
      status,
      nextRetryAt
    ]) => ({
      queueId: id,
      operationId: `${originNode}-${id}`,
      tableName,
      operation,
      recordId: recordId ?? null,
      payload: JSON.parse(payload),
      organizationId: organizationId ?? null,
      userId: userId ?? null,
      queuedAt: queuedAt || null,
      updatedAt,
      retryCount: Number(retryCount || 0),
      status,
      nextRetryAt,
      originNode
    })
  );
}

export async function markChangesSyncing(queueIds) {
  if (!queueIds.length) {
    return;
  }

  const db = await getDb();
  const currentTime = nowIso();

  for (const queueId of queueIds) {
    const stmt = db.prepare(`
      UPDATE sync_queue
      SET status = 'syncing',
          last_attempt_at = ?,
          last_error = NULL
      WHERE id = ?
    `);
    stmt.run([currentTime, queueId]);
    stmt.free();
  }

  await persistDb();
}

export async function markChangesSynced(queueIds) {
  if (!queueIds.length) {
    return;
  }

  const db = await getDb();
  const currentTime = nowIso();

  for (const queueId of queueIds) {
    const stmt = db.prepare(`
      UPDATE sync_queue
      SET synced = 1,
          status = 'synced',
          last_error = NULL,
          next_retry_at = NULL,
          last_attempt_at = ?,
          updated_at = COALESCE(updated_at, ?)
      WHERE id = ?
    `);
    stmt.run([currentTime, currentTime, queueId]);
    stmt.free();
  }

  await persistDb();
}

export async function markChangesFailed(queueItems, errorMessage) {
  if (!queueItems.length) {
    return;
  }

  const db = await getDb();
  const currentTime = nowIso();

  for (const item of queueItems) {
    const retryCount = Number(item.retryCount || 0) + 1;
    const nextRetryAt = computeNextRetryAt(retryCount);
    const resolvedErrorMessage = item.reason || errorMessage;
    const stmt = db.prepare(`
      UPDATE sync_queue
      SET status = 'failed',
          retry_count = ?,
          last_error = ?,
          last_attempt_at = ?,
          next_retry_at = ?
      WHERE id = ?
    `);
    stmt.run([retryCount, resolvedErrorMessage, currentTime, nextRetryAt, item.queueId]);
    stmt.free();
  }

  await persistDb();
}

export async function markChangesConflict(queueItems, errorMessage) {
  if (!queueItems.length) {
    return;
  }

  const db = await getDb();
  const currentTime = nowIso();

  for (const item of queueItems) {
    const resolvedErrorMessage = item.reason || errorMessage;
    const stmt = db.prepare(`
      UPDATE sync_queue
      SET status = 'conflict',
          last_error = ?,
          last_attempt_at = ?,
          next_retry_at = NULL
      WHERE id = ?
    `);
    stmt.run([resolvedErrorMessage, currentTime, item.queueId]);
    stmt.free();
  }

  await persistDb();
}

export async function getSyncQueueSummary() {
  const db = await getDb();
  const result = db.exec(`
    SELECT
      SUM(CASE WHEN synced = 0 AND status IN ('pending', 'syncing') THEN 1 ELSE 0 END) AS pending_count,
      SUM(CASE WHEN synced = 0 AND status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
      SUM(CASE WHEN synced = 0 AND status = 'conflict' THEN 1 ELSE 0 END) AS conflict_count,
      MIN(CASE WHEN synced = 0 AND status = 'failed' THEN next_retry_at ELSE NULL END) AS next_retry_at
    FROM sync_queue
  `);

  if (!result.length || !result[0].values.length) {
    return {
      pendingCount: 0,
      failedCount: 0,
      conflictCount: 0,
      nextRetryAt: null
    };
  }

  const [pendingCount, failedCount, conflictCount, nextRetryAt] = result[0].values[0];

  return {
    pendingCount: Number(pendingCount || 0),
    failedCount: Number(failedCount || 0),
    conflictCount: Number(conflictCount || 0),
    nextRetryAt: nextRetryAt || null
  };
}

export async function getSyncQueueItems(status, limit = 15) {
  const db = await getDb();
  const safeStatus = String(status || "").replace(/'/g, "''");
  const safeLimit = Math.max(1, Number(limit) || 15);
  const result = db.exec(`
    SELECT
      id,
      table_name,
      operation,
      payload,
      record_id,
      organization_id,
      user_id,
      queued_at,
      retry_count,
      last_error,
      last_attempt_at,
      next_retry_at,
      updated_at
    FROM sync_queue
    WHERE synced = 0
      AND status = '${safeStatus}'
    ORDER BY id DESC
    LIMIT ${safeLimit}
  `);

  if (!result.length) {
    return [];
  }

  return result[0].values.map(
    ([
      id,
      tableName,
      operation,
      payload,
      recordId,
      organizationId,
      userId,
      queuedAt,
      retryCount,
      lastError,
      lastAttemptAt,
      nextRetryAt,
      updatedAt
    ]) => ({
      queueId: Number(id),
      tableName,
      operation,
      recordId: recordId ?? null,
      payload: JSON.parse(payload),
      organizationId: organizationId ?? null,
      userId: userId ?? null,
      queuedAt: queuedAt || null,
      retryCount: Number(retryCount || 0),
      lastError: lastError || null,
      lastAttemptAt: lastAttemptAt || null,
      nextRetryAt: nextRetryAt || null,
      updatedAt: updatedAt || null
    })
  );
}

export async function retrySyncQueueByStatus(status) {
  const db = await getDb();
  const safeStatus = String(status || "").replace(/'/g, "''");
  const stmt = db.prepare(`
    UPDATE sync_queue
    SET status = 'pending',
        retry_count = 0,
        last_error = NULL,
        next_retry_at = NULL,
        last_attempt_at = NULL
    WHERE synced = 0
      AND status = ?
  `);
  stmt.run([safeStatus]);
  stmt.free();
  await persistDb();
}

export async function discardSyncQueueByStatus(status) {
  const db = await getDb();
  const safeStatus = String(status || "").replace(/'/g, "''");
  const stmt = db.prepare(`
    DELETE FROM sync_queue
    WHERE synced = 0
      AND status = ?
  `);
  stmt.run([safeStatus]);
  stmt.free();
  await persistDb();
}

export async function retrySyncQueueById(queueId, options = {}) {
  const db = await getDb();
  const currentTime = nowIso();
  const shouldBumpUpdatedAt = Boolean(options.bumpUpdatedAt);

  const stmt = db.prepare(`
    UPDATE sync_queue
    SET status = 'pending',
        retry_count = 0,
        last_error = NULL,
        next_retry_at = NULL,
        last_attempt_at = NULL,
        updated_at = CASE
          WHEN ? = 1 THEN ?
          ELSE COALESCE(updated_at, ?)
        END
    WHERE synced = 0
      AND id = ?
  `);
  stmt.run([shouldBumpUpdatedAt ? 1 : 0, currentTime, currentTime, Number(queueId)]);
  stmt.free();
  await persistDb();
}

export async function discardSyncQueueById(queueId) {
  const db = await getDb();
  const stmt = db.prepare(`
    DELETE FROM sync_queue
    WHERE synced = 0
      AND id = ?
  `);
  stmt.run([Number(queueId)]);
  stmt.free();
  await persistDb();
}
