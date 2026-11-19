import { api } from "./api";
import { OFFLINE_SYNC_ENABLED } from "./featureFlags";
import {
  getPendingChanges,
  markChangesConflict,
  markChangesFailed,
  markChangesSynced,
  markChangesSyncing
} from "../offline/sqliteClient";

function isNonRetryableFailure(reason) {
  const message = String(reason || "").toLowerCase();

  const nonRetryablePatterns = [
    "validation",
    "format",
    "introuvable",
    "deja",
    "already",
    "insuffisant",
    "depasse",
    "forbidden",
    "unauthorized",
    "not found"
  ];

  return nonRetryablePatterns.some((pattern) => message.includes(pattern));
}

export async function syncPendingChanges() {
  if (!OFFLINE_SYNC_ENABLED) {
    return {
      processed: 0,
      results: [],
      disabled: true
    };
  }

  const changes = await getPendingChanges();

  if (!changes.length) {
    return { processed: 0, results: [] };
  }

  await markChangesSyncing(changes.map((change) => change.queueId));

  try {
    const response = await http.raw.post("/sync", {
      changes: changes.map(({ queueId, retryCount, status, nextRetryAt, ...change }) => change)
    });

    const resultsByOperationId = new Map(
      response.data.results.map((result) => [result.operationId, result])
    );
    const successful = [];
    const conflicts = [];
    const failed = [];

    for (const change of changes) {
      const result = resultsByOperationId.get(change.operationId);

      if (!result || result.status === "failed") {
        const failureReason = result?.reason || "Echec de synchronisation";
        const nonRetryable = isNonRetryableFailure(failureReason);

        if (nonRetryable) {
          conflicts.push({
            ...change,
            reason: failureReason
          });
          continue;
        }

        failed.push({
          ...change,
          reason: failureReason
        });
        continue;
      }

      if (result.status === "conflict") {
        conflicts.push({
          ...change,
          reason: result.reason || "Conflit detecte avec une version plus recente"
        });
        continue;
      }

      successful.push(change.queueId);
    }

    await markChangesSynced(successful);
    await markChangesConflict(conflicts, "Conflit detecte avec une version serveur plus recente.");
    await markChangesFailed(failed, "La synchronisation a echoue. Nouvelle tentative programmee.");

    return response.data;
  } catch (error) {
    await markChangesFailed(
      changes,
      error?.response?.data?.error || error?.message || "Synchronisation impossible."
    );
    throw error;
  }
}
