import { useEffect, useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { http } from "../services/httpClient";
import {
  discardSyncQueueById,
  discardSyncQueueByStatus,
  getSyncQueueItems,
  getSyncQueueSummary,
  retrySyncQueueById,
  retrySyncQueueByStatus
} from "../offline/sqliteClient";
import { OFFLINE_SYNC_ENABLED } from "../services/featureFlags";
import { syncPendingChanges } from "../services/syncService";
import { pushNotification } from "../store/notificationStore";

const STATUS_OPTIONS = ["pending", "failed", "conflict"];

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

function SummaryCard({ label, value, tone = "slate" }) {
  const tones = {
    slate: "border-slate-200 bg-white text-ink",
    amber: "border-amber-200 bg-amber-50 text-amber-800",
    rose: "border-rose-200 bg-rose-50 text-rose-800",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-800"
  };

  return (
    <div className={`rounded-[24px] border p-5 shadow-sm ${tones[tone] || tones.slate}`}>
      <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <p className="mt-3 font-display text-3xl font-semibold">{value}</p>
    </div>
  );
}

export function OfflineQueueDebugPage() {
  const [summary, setSummary] = useState({
    pendingCount: 0,
    failedCount: 0,
    conflictCount: 0,
    nextRetryAt: null
  });
  const [status, setStatus] = useState("pending");
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [serverSnapshots, setServerSnapshots] = useState({});

  async function refresh() {
    const [nextSummary, nextItems] = await Promise.all([
      getSyncQueueSummary(),
      getSyncQueueItems(status, 50)
    ]);

    setSummary(nextSummary);
    setItems(nextItems);
  }

  useEffect(() => {
    let mounted = true;

    async function load() {
      setIsLoading(true);

      try {
        await refresh();
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    load().catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, [status]);

  async function handleRetryAll() {
    setIsProcessing(true);

    try {
      await retrySyncQueueByStatus(status);
      await syncPendingChanges().catch(() => undefined);
      await refresh();
      pushNotification({
        type: "success",
        title: "File SQLite",
        message: `Les entrees ${status} ont ete rejouees.`
      });
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleDiscardAll() {
    setIsProcessing(true);

    try {
      await discardSyncQueueByStatus(status);
      await refresh();
      pushNotification({
        type: "info",
        title: "File SQLite",
        message: `Les entrees ${status} ont ete retirees.`
      });
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleRetryOne(queueId) {
    setIsProcessing(true);

    try {
      await retrySyncQueueById(queueId);
      await syncPendingChanges().catch(() => undefined);
      await refresh();
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleDiscardOne(queueId) {
    setIsProcessing(true);

    try {
      await discardSyncQueueById(queueId);
      await refresh();
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleSyncNow() {
    setIsProcessing(true);

    try {
      const result = await syncPendingChanges();
      await refresh();
      pushNotification({
        type: "success",
        title: "File SQLite",
        message: `${result.processed || 0} entree(s) traitee(s) par la synchronisation.`
      });
    } catch (error) {
      pushNotification({
        type: "error",
        title: "File SQLite",
        message: error?.message || "Synchronisation impossible."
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

  if (!OFFLINE_SYNC_ENABLED) {
    return (
      <AppLayout title="Debug SQLite" description="Inspection technique de la file locale de synchronisation.">
        <Panel className="text-sm text-slate-600">
          Le mode offline SQLite est desactive dans cette build.
        </Panel>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Debug SQLite" description="Inspection technique de la file locale et des entrees de synchronisation offline.">

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Pending" value={summary.pendingCount} tone="amber" />
        <SummaryCard label="Failed" value={summary.failedCount} tone="slate" />
        <SummaryCard label="Conflict" value={summary.conflictCount} tone="rose" />
        <SummaryCard
          label="Next Retry"
          value={
            summary.nextRetryAt
              ? new Date(summary.nextRetryAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                })
              : "-"
          }
          tone="emerald"
        />
      </div>

      <Panel
        title="File de synchronisation locale"
        description="Gérer et inspecter les entrées de la file de synchronisation offline SQLite."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={`rounded-full px-4 py-2 text-sm ${
                  status === option
                    ? "bg-ink text-white"
                    : "border border-slate-200 bg-white text-slate-700"
                }`}
                onClick={() => setStatus(option)}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700 disabled:opacity-50"
              onClick={() => refresh().catch(() => undefined)}
              disabled={isProcessing}
            >
              Rafraichir
            </button>
            <button
              type="button"
              className="rounded-full bg-ink px-4 py-2 text-sm text-white disabled:opacity-50"
              onClick={handleSyncNow}
              disabled={isProcessing}
            >
              Sync now
            </button>
            <button
              type="button"
              className="rounded-full border border-amber-200 px-4 py-2 text-sm text-amber-700 disabled:opacity-50"
              onClick={handleRetryAll}
              disabled={isProcessing}
            >
              Rejouer {status}
            </button>
            <button
              type="button"
              className="rounded-full border border-rose-200 px-4 py-2 text-sm text-rose-700 disabled:opacity-50"
              onClick={handleDiscardAll}
              disabled={isProcessing}
            >
              Vider {status}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-6 text-sm text-slate-500">Chargement de la file locale...</div>
        ) : items.length ? (
          <div className="mt-6 space-y-3">
            {items.map((item) => (
              <div key={item.queueId} className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      #{item.queueId} - {item.tableName} - {item.operation}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      recordId: {item.recordId ?? "-"} | org: {item.organizationId ?? "-"} | user:{" "}
                      {item.userId ?? "-"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-full border border-amber-200 px-3 py-1 text-xs text-amber-700 disabled:opacity-50"
                      onClick={() => handleRetryOne(item.queueId)}
                      disabled={isProcessing}
                    >
                      Rejouer
                    </button>
                    <button
                      type="button"
                      className="rounded-full border border-rose-200 px-3 py-1 text-xs text-rose-700 disabled:opacity-50"
                      onClick={() => handleDiscardOne(item.queueId)}
                      disabled={isProcessing}
                    >
                      Supprimer
                    </button>
                    <button
                      type="button"
                      className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-700 disabled:opacity-50"
                      onClick={() => loadServerSnapshot(item)}
                      disabled={isProcessing || !resolveRecordId(item) || !conflictEndpointByTable[item.tableName]}
                    >
                      Voir serveur
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 xl:grid-cols-3">
                  <div className="rounded-2xl bg-white p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Meta
                    </p>
                    <pre className="mt-2 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-700">
{JSON.stringify(
  {
    queuedAt: item.queuedAt,
    updatedAt: item.updatedAt,
    retryCount: item.retryCount,
    lastError: item.lastError,
    lastAttemptAt: item.lastAttemptAt,
    nextRetryAt: item.nextRetryAt
  },
  null,
  2
)}
                    </pre>
                  </div>

                  <div className="rounded-2xl bg-white p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Payload
                    </p>
                    <pre className="mt-2 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-700">
{JSON.stringify(item.payload, null, 2)}
                    </pre>
                  </div>

                  <div className="rounded-2xl bg-white p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                      Serveur
                    </p>
                    {serverSnapshots[item.queueId]?.loading ? (
                      <p className="mt-2 text-xs text-slate-500">Chargement...</p>
                    ) : serverSnapshots[item.queueId]?.error ? (
                      <p className="mt-2 text-xs text-rose-700">{serverSnapshots[item.queueId].error}</p>
                    ) : serverSnapshots[item.queueId]?.data ? (
                      <pre className="mt-2 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-700">
{JSON.stringify(serverSnapshots[item.queueId].data, null, 2)}
                      </pre>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">
                        Aucune vue serveur chargee pour cette entree.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 text-sm text-slate-500">Aucune entree pour le statut `{status}`.</div>
        )}
      </Panel>
    </AppLayout>
  );
}
