import { getApiErrorMessage } from "./errors";
import { OFFLINE_SYNC_ENABLED } from "./featureFlags";
import { queueChange } from "../offline/sqliteClient";

function isOfflineLikeError(error) {
  return !error?.response;
}

export async function runOfflineCapableMutation({
  request,
  queueTableName,
  queueOperation = "INSERT",
  queuePayload,
  queueRecordId,
  successMessage,
  queuedMessage
}) {
  try {
    const data = await request();

    return {
      status: "success",
      data,
      message: successMessage || "Operation effectuee avec succes."
    };
  } catch (error) {
    if (OFFLINE_SYNC_ENABLED && queueTableName && queuePayload && isOfflineLikeError(error)) {
      await queueChange(queueTableName, queueOperation, queuePayload, {
        recordId: queueRecordId
      });

      return {
        status: "queued",
        data: null,
        message: queuedMessage || "Operation mise en attente pour synchronisation."
      };
    }

    if (!OFFLINE_SYNC_ENABLED && isOfflineLikeError(error)) {
      throw new Error(
        "Mode hors ligne indisponible pour le moment. Reessayez avec la connexion reseau active."
      );
    }

    throw new Error(getApiErrorMessage(error));
  }
}
