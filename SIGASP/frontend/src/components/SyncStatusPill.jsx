import { useEffect, useState } from "react";
import { OFFLINE_SYNC_ENABLED } from "../services/featureFlags";
import { http } from "../services/httpClient";
import {
  discardSyncQueueById,
  discardSyncQueueByStatus,
  getSyncQueueItems,
  getSyncQueueSummary,
  retrySyncQueueById,
  retrySyncQueueByStatus
} from "../offline/sqliteClient";
import { syncPendingChanges } from "../services/syncService";
import { pushNotification } from "../store/notificationStore";

const conflictEndpointByTable = {
  products: (id) => `/products/${id}`,
  suppliers: (id) => `/suppliers/${id}`,
  purchases: (id) => `/purchases/${id}`,
  payments: (id) => `/payments/${id}`,
  stock_entries: (id) => `/stock/entries/${id}`
};

function resolveRecordId(item) {
  if (item?.recordId !== undefined && item?.recordId !== null) {
    return Number(item.recordId);
  }

  if (item?.payload?.id !== undefined && item?.payload?.id !== null) {
    return Number(item.payload.id);
  }

  if (item?.payload?.recordId !== undefined && item?.payload?.recordId !== null) {
    return Number(item.payload.recordId);
  }

  return null;
}

export function SyncStatusPill() {
  const [summary, setSummary] = useState({
    pendingCount: 0,
    failedCount: 0,
    conflictCount: 0,
    nextRetryAt: null
  });
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [failedItems, setFailedItems] = useState([]);
  const [conflictItems, setConflictItems] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [serverSnapshots, setServerSnapshots] = useState({});

  if (!OFFLINE_SYNC_ENABLED) {
    return (
      <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-lg">
        Synchronisation offline desactivee
      </div>
    );
  }

  async function refreshSummary() {
    const nextSummary = await getSyncQueueSummary();
    setSummary(nextSummary);
  }

  async function refreshDetails() {
    const [nextFailedItems, nextConflictItems] = await Promise.all([
      getSyncQueueItems("failed", 10),
      getSyncQueueItems("conflict", 10)
    ]);

    setFailedItems(nextFailedItems);
    setConflictItems(nextConflictItems);
  }

  useEffect(() => {
    let mounted = true;

    async function refresh() {
      if (!mounted) {
        return;
      }

      await refreshSummary();
    }

    refresh();
    const timer = setInterval(refresh, 5000);

    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!isPanelOpen) {
      return;
    }

    refreshDetails().catch(() => undefined);
  }, [isPanelOpen]);

  useEffect(() => {
    if (!isPanelOpen || !conflictItems.length) {
      return;
    }

    conflictItems.forEach((item) => {
      const recordId = resolveRecordId(item);
      const endpointBuilder = conflictEndpointByTable[item.tableName];

      if (!recordId || !endpointBuilder) {
        return;
      }

      if (serverSnapshots[item.queueId]?.data || serverSnapshots[item.queueId]?.loading) {
        return;
      }

      loadServerSnapshot(item).catch(() => undefined);
    });
  }, [conflictItems, isPanelOpen]);

  let label = "Synchronisation a jour";
  let palette = "border-emerald-200 bg-emerald-50 text-emerald-700";

  if (summary.conflictCount > 0) {
    label = `${summary.conflictCount} conflit(s) a resoudre dans la file offline`;
    palette = "border-rose-200 bg-rose-50 text-rose-700";
  } else if (summary.failedCount > 0) {
    const retrySuffix = summary.nextRetryAt
      ? `, retry apres ${new Date(summary.nextRetryAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit"
        })}`
      : "";
    label = `${summary.failedCount} synchronisation(s) en echec${retrySuffix}`;
    palette = "border-orange-200 bg-orange-50 text-orange-700";
  } else if (summary.pendingCount > 0) {
    label = `${summary.pendingCount} action(s) en attente de synchronisation`;
    palette = "border-amber-200 bg-amber-50 text-amber-700";
  }

  async function handleRetry(status) {
    setIsProcessing(true);
    try {
      await retrySyncQueueByStatus(status);
      await syncPendingChanges().catch(() => undefined);
      await refreshSummary();
      await refreshDetails();
      pushNotification({
        type: "success",
        title: "Synchronisation",
        message: "Les actions selectionnees ont ete remises en file de synchronisation."
      });
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleDiscard(status) {
    setIsProcessing(true);
    try {
      await discardSyncQueueByStatus(status);
      await refreshSummary();
      await refreshDetails();
      pushNotification({
        type: "info",
        title: "Synchronisation",
        message: "Les actions selectionnees ont ete retirees de la file offline."
      });
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleResolveKeepLocal(queueId) {
    setIsProcessing(true);
    try {
      await retrySyncQueueById(queueId, { bumpUpdatedAt: true });
      await syncPendingChanges().catch(() => undefined);
      await refreshSummary();
      await refreshDetails();
      pushNotification({
        type: "success",
        title: "Synchronisation",
        message: "Conflit resolu en conservant la version locale."
      });
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleResolveKeepServer(queueId) {
    setIsProcessing(true);
    try {
      await discardSyncQueueById(queueId);
      await refreshSummary();
      await refreshDetails();
      pushNotification({
        type: "info",
        title: "Synchronisation",
        message: "Conflit resolu en conservant la version serveur."
      });
    } finally {
      setIsProcessing(false);
    }
  }

  async function loadServerSnapshot(item) {
    const recordId = resolveRecordId(item);
    const endpointBuilder = conflictEndpointByTable[item.tableName];

    if (!recordId || !endpointBuilder) {
      return;
    }

    setServerSnapshots((current) => ({
      ...current,
      [item.queueId]: {
        loading: true,
        data: null,
        error: null
      }
    }));

    try {
      const data = await http.get(endpointBuilder(recordId));
      setServerSnapshots((current) => ({
        ...current,
        [item.queueId]: {
          loading: false,
          data,
          error: null
        }
      }));
    } catch (error) {
      setServerSnapshots((current) => ({
        ...current,
        [item.queueId]: {
          loading: false,
          data: null,
          error: error?.response?.data?.error || error?.message || "Lecture serveur impossible."
        }
      }));
    }
  }

  const showActions = summary.failedCount > 0 || summary.conflictCount > 0;

  return (
    <div className="relative">
      <button
        type="button"
        className={`rounded-full border px-4 py-2 text-sm ${palette}`}
        onClick={() => setIsPanelOpen((current) => !current)}
      >
        {label}
      </button>

      {isPanelOpen ? (
        <div className="absolute bottom-14 right-0 w-[28rem] rounded-3xl border border-slate-200 bg-white p-4 text-slate-700 shadow-2xl">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Pilotage de la file offline</p>
            <button
              type="button"
              className="rounded-full px-3 py-1 text-xs text-slate-500 hover:bg-slate-100"
              onClick={() => setIsPanelOpen(false)}
            >
              Fermer
            </button>
          </div>

          <div className="mt-3 space-y-2 text-xs text-slate-500">
            <p>{summary.pendingCount} en attente, {summary.failedCount} en echec, {summary.conflictCount} en conflit.</p>
          </div>

          {showActions ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {summary.failedCount > 0 ? (
                <button
                  type="button"
                  className="rounded-full border border-amber-200 px-3 py-2 text-xs font-medium text-amber-700 disabled:opacity-50"
                  onClick={() => handleRetry("failed")}
                  disabled={isProcessing}
                >
                  Rejouer les echecs
                </button>
              ) : null}
              {summary.conflictCount > 0 ? (
                <button
                  type="button"
                  className="rounded-full border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 disabled:opacity-50"
                  onClick={() => handleRetry("conflict")}
                  disabled={isProcessing}
                >
                  Rejouer les conflits
                </button>
              ) : null}
              {summary.conflictCount > 0 ? (
                <button
                  type="button"
                  className="rounded-full border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:opacity-50"
                  onClick={() => handleDiscard("conflict")}
                  disabled={isProcessing}
                >
                  Abandonner les conflits
                </button>
              ) : null}
            </div>
          ) : null}

          {failedItems.length ? (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600">Derniers echecs</p>
              <div className="mt-2 space-y-2">
                {failedItems.map((item) => (
                  <div key={item.queueId} className="rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2">
                    <p className="text-xs font-semibold text-ink">{item.tableName} - {item.operation}</p>
                    <p className="mt-1 text-xs text-amber-700">{item.lastError || "Erreur inconnue"}</p>
                    <div className="mt-2">
                      <button
                        type="button"
                        className="rounded-full border border-amber-200 px-2 py-1 text-[11px] font-medium text-amber-700 disabled:opacity-50"
                        disabled={isProcessing}
                        onClick={() => handleResolveKeepLocal(item.queueId)}
                      >
                        Rejouer cette entree
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {conflictItems.length ? (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-600">Derniers conflits</p>
              <div className="mt-2 space-y-2">
                {conflictItems.map((item) => (
                  <div key={item.queueId} className="rounded-2xl border border-rose-100 bg-rose-50 px-3 py-2">
                    <p className="text-xs font-semibold text-ink">{item.tableName} - {item.operation}</p>
                    <p className="mt-1 text-xs text-rose-700">{item.lastError || "Conflit detecte"}</p>
                    <div className="mt-2 rounded-2xl border border-rose-100 bg-white p-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Comparaison local vs serveur
                      </p>
                      <div className="mt-2 grid gap-2 xl:grid-cols-2">
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-2">
                          <p className="text-[11px] font-semibold text-slate-600">Local</p>
                          <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[11px] text-slate-700">
                            {JSON.stringify(item.payload || {}, null, 2)}
                          </pre>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-2">
                          <p className="text-[11px] font-semibold text-slate-600">Serveur</p>
                          {serverSnapshots[item.queueId]?.loading ? (
                            <p className="mt-1 text-[11px] text-slate-500">Chargement de la version serveur...</p>
                          ) : serverSnapshots[item.queueId]?.error ? (
                            <p className="mt-1 text-[11px] text-rose-700">
                              {serverSnapshots[item.queueId].error}
                            </p>
                          ) : serverSnapshots[item.queueId]?.data ? (
                            <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[11px] text-slate-700">
                              {JSON.stringify(serverSnapshots[item.queueId].data, null, 2)}
                            </pre>
                          ) : (
                            <p className="mt-1 text-[11px] text-slate-500">
                              Aucune version serveur chargee pour cette entree.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="rounded-full border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 disabled:opacity-50"
                        disabled={isProcessing}
                        onClick={() => loadServerSnapshot(item)}
                      >
                        Rafraichir serveur
                      </button>
                      <button
                        type="button"
                        className="rounded-full border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-700 disabled:opacity-50"
                        disabled={isProcessing}
                        onClick={() => handleResolveKeepLocal(item.queueId)}
                      >
                        Garder local
                      </button>
                      <button
                        type="button"
                        className="rounded-full border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 disabled:opacity-50"
                        disabled={isProcessing}
                        onClick={() => handleResolveKeepServer(item.queueId)}
                      >
                        Garder serveur
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
