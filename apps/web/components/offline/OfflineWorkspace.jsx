"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { OfflineDeviceForm } from "./OfflineDeviceForm.jsx";
import { OfflineBatchSyncForm } from "./OfflineBatchSyncForm.jsx";

const OUTBOX_PAGE_SIZE = 50;

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function Reference({ value }) {
  return value ? <code>{value}</code> : "—";
}

function resultSummary(event) {
  const result = event.payload?.result;
  if (event.payload?.status === "applied") {
    return result?.entityId ? `Ressource ${result.entityId}` : "Commande appliquée";
  }
  if (typeof result?.message === "string") return result.message;
  if (typeof result?.code === "string") return result.code;
  return event.payload?.status || "Résultat indisponible";
}

export function OfflineWorkspace() {
  const { api, user } = useAuth();
  const canReadOffline = hasPermission(user, "offline:sync");
  const canManageDevices = hasPermission(user, "offline:devices:manage");
  const [devices, setDevices] = useState(null);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [devicesError, setDevicesError] = useState(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [outboxItems, setOutboxItems] = useState([]);
  const [outboxLoading, setOutboxLoading] = useState(false);
  const [outboxError, setOutboxError] = useState(null);
  const [outboxCursorError, setOutboxCursorError] = useState("");
  const [hasMoreOutbox, setHasMoreOutbox] = useState(false);
  const [mutationError, setMutationError] = useState(null);
  const [mutationBusy, setMutationBusy] = useState(false);
  const [confirmDeviceId, setConfirmDeviceId] = useState("");
  const [confirmAck, setConfirmAck] = useState(false);

  useEffect(() => {
    if (!canReadOffline) return undefined;
    let active = true;
    setDevicesLoading(true);
    setDevicesError(null);
    setDevices(null);
    api.listOfflineDevices()
      .then((result) => {
        if (!active) return;
        setDevices(result);
        const firstOwnedDevice = result.find((device) => device.userId === user?.id);
        setSelectedDeviceId(firstOwnedDevice?.id || "");
      })
      .catch((error) => {
        if (active) setDevicesError(describeApiError(error));
      })
      .finally(() => {
        if (active) setDevicesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, canReadOffline, user?.id]);

  useEffect(() => {
    if (!canReadOffline || !selectedDeviceId) {
      setOutboxItems([]);
      setHasMoreOutbox(false);
      return undefined;
    }

    let active = true;
    setOutboxLoading(true);
    setOutboxError(null);
    setOutboxCursorError("");
    setOutboxItems([]);
    setHasMoreOutbox(false);
    api.listOfflineOutbox(selectedDeviceId, "0", OUTBOX_PAGE_SIZE)
      .then((result) => {
        if (!active) return;
        setOutboxItems(result.items);
        setHasMoreOutbox(result.items.length === result.pageSize);
      })
      .catch((error) => {
        if (active) setOutboxError(describeApiError(error));
      })
      .finally(() => {
        if (active) setOutboxLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, canReadOffline, selectedDeviceId]);

  async function loadMoreOutbox() {
    if (outboxLoading || !selectedDeviceId) return;
    const lastItem = outboxItems[outboxItems.length - 1];
    if (!lastItem || !/^\d+$/.test(lastItem.id)
      || !Number.isSafeInteger(Number(lastItem.id))) {
      setOutboxCursorError(
        "L’identifiant du dernier événement dépasse le curseur numérique sûr accepté par l’API.",
      );
      return;
    }

    setOutboxLoading(true);
    setOutboxError(null);
    setOutboxCursorError("");
    try {
      const result = await api.listOfflineOutbox(
        selectedDeviceId,
        lastItem.id,
        OUTBOX_PAGE_SIZE,
      );
      setOutboxItems((current) => [...current, ...result.items]);
      setHasMoreOutbox(result.items.length === result.pageSize);
    } catch (error) {
      setOutboxError(describeApiError(error));
    } finally {
      setOutboxLoading(false);
    }
  }

  async function refreshDevices() {
    const result = await api.listOfflineDevices();
    setDevices(result);
    return result;
  }

  async function registerDevice(payload) {
    setMutationBusy(true);
    setMutationError(null);
    try {
      await api.registerOfflineDevice(payload);
      await refreshDevices();
      setSelectedDeviceId(payload.deviceId);
      return true;
    } catch (error) {
      setMutationError(describeApiError(error));
      return false;
    } finally {
      setMutationBusy(false);
    }
  }

  async function revokeDevice(deviceId) {
    if (confirmDeviceId !== deviceId) return;
    setMutationBusy(true);
    setMutationError(null);
    try {
      await api.revokeOfflineDevice(deviceId);
      setConfirmDeviceId("");
      await refreshDevices();
    } catch (error) {
      setMutationError(describeApiError(error));
    } finally {
      setMutationBusy(false);
    }
  }

  async function acknowledgeOutbox() {
    const lastItem = outboxItems[outboxItems.length - 1];
    if (!confirmAck || !selectedDevice || !lastItem || !/^\d+$/.test(lastItem.id)
      || !Number.isSafeInteger(Number(lastItem.id)) || Number(lastItem.id) <= 0) return;
    setMutationBusy(true);
    setMutationError(null);
    try {
      await api.acknowledgeOfflineOutbox(selectedDevice.id, Number(lastItem.id));
      setConfirmAck(false);
      const result = await api.listOfflineOutbox(selectedDevice.id, "0", OUTBOX_PAGE_SIZE);
      setOutboxItems(result.items);
      setHasMoreOutbox(result.items.length === result.pageSize);
    } catch (error) {
      setMutationError(describeApiError(error));
    } finally {
      setMutationBusy(false);
    }
  }

  const selectedDevice = devices?.find((device) => device.id === selectedDeviceId);
  const lastOutboxId = outboxItems[outboxItems.length - 1]?.id;
  const canAcknowledgeLoaded = Boolean(lastOutboxId && /^\d+$/.test(lastOutboxId)
    && Number.isSafeInteger(Number(lastOutboxId)) && Number(lastOutboxId) > 0);
  const deviceColumns = [
    { key: "name", label: "Terminal" },
    { key: "id", label: "Identifiant", render: (device) => <Reference value={device.id} /> },
    { key: "userId", label: "Propriétaire", render: (device) => <Reference value={device.userId} /> },
    { key: "platform", label: "Plateforme" },
    { key: "clientVersion", label: "Version" },
    { key: "lastClientSequence", label: "Dernière séquence" },
    { key: "lastSeenAt", label: "Dernière activité", render: (device) => formatDateTime(device.lastSeenAt) },
    { key: "revokedAt", label: "Révoqué le", render: (device) => formatDateTime(device.revokedAt) },
    {
      key: "outbox",
      label: "Événements",
      render: (device) => device.userId === user?.id
        ? (
          <Button
            variant="quiet"
            disabled={outboxLoading}
            aria-label={`Consulter les événements du terminal ${device.name}`}
            onClick={() => setSelectedDeviceId(device.id)}
          >
            Consulter
          </Button>
        )
        : <span>Réservé au propriétaire</span>,
    },
    ...(canManageDevices ? [{
      key: "manage",
      label: "Gestion",
      render: (device) => device.revokedAt ? <span>Terminal révoqué</span> : (
        <div className="section-stack">
          <label className="field"><span className="field-label">Confirmer la révocation de {device.name}</span><span><input type="checkbox" checked={confirmDeviceId === device.id} onChange={(event) => setConfirmDeviceId(event.target.checked ? device.id : "")} /> Cette action désactive définitivement ce terminal.</span></label>
          <Button variant="quiet" disabled={mutationBusy || confirmDeviceId !== device.id} onClick={() => revokeDevice(device.id)}>Révoquer</Button>
        </div>
      ),
    }] : []),
  ];

  const outboxColumns = [
    { key: "id", label: "Événement" },
    { key: "operationId", label: "Opération", render: (event) => <Reference value={event.operationId} /> },
    { key: "sequence", label: "Séquence", render: (event) => event.payload.sequence },
    { key: "commandType", label: "Commande", render: (event) => event.payload.commandType },
    { key: "status", label: "Résultat", render: (event) => event.payload.status },
    { key: "summary", label: "Résumé", render: resultSummary },
    { key: "createdAt", label: "Créé le", render: (event) => formatDateTime(event.createdAt) },
  ];

  return (
    <div className="page-stack">
      <header id="offline" className="page-heading" aria-labelledby="offline-heading">
        <p className="eyebrow">Offline · consultation</p>
        <h2 id="offline-heading">État de la synchronisation hors ligne</h2>
        <p className="page-lede">
          Consultez les terminaux visibles par votre compte et les résultats non
          acquittés de vos propres terminaux. Les commandes synchronisées restent
          soumises aux contrats propres à Stock, Achats et Finance.
        </p>
      </header>

      {!canReadOffline && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder offline:sync pour consulter les terminaux et l’outbox.
        </AlertMessage>
      )}

      {canReadOffline && (
        <>
          {mutationError && <AlertMessage title="Action Offline impossible" requestId={mutationError.requestId}>{mutationError.message}</AlertMessage>}
          {canManageDevices && <OfflineDeviceForm onSubmit={registerDevice} busy={mutationBusy} />}
          <OfflineBatchSyncForm api={api} devices={devices || []} user={user} onSynced={refreshDevices} />
          <section className="section-stack" aria-labelledby="offline-devices-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">01 · Appareils</p>
                <h3 id="offline-devices-title">Terminaux enregistrés</h3>
              </div>
              <span>{devices?.length ?? "—"}</span>
            </div>

            {devicesError && (
              <AlertMessage title="Terminaux indisponibles" requestId={devicesError.requestId}>
                {devicesError.message}
              </AlertMessage>
            )}
            {devicesLoading && (
              <p className="loading-note" role="status">Chargement des terminaux…</p>
            )}
            {!devicesLoading && devices && (
              <DataTable
                caption="Terminaux hors ligne visibles"
                columns={deviceColumns}
                rows={devices}
                rowKey={(device) => device.id}
                emptyTitle="Aucun terminal enregistré"
                emptyDescription="Aucun terminal hors ligne visible n’a été retourné par l’API."
              />
            )}
          </section>

          <SurfaceCard title="Événements non acquittés">
            {!selectedDevice && (
              <EmptyState
                title="Aucun terminal personnel disponible"
                description="L’API autorise la lecture de l’outbox uniquement pour un terminal appartenant au compte connecté."
              />
            )}
            {selectedDevice && (
              <div className="section-stack">
                <p>
                  Terminal sélectionné : <strong>{selectedDevice.name}</strong>{" "}
                  <Reference value={selectedDevice.id} />
                </p>
                {outboxError && (
                  <AlertMessage title="Outbox indisponible" requestId={outboxError.requestId}>
                    {outboxError.message}
                  </AlertMessage>
                )}
                {outboxCursorError && (
                  <AlertMessage title="Pagination indisponible">
                    {outboxCursorError}
                  </AlertMessage>
                )}
                {outboxLoading && (
                  <p className="loading-note" role="status">Chargement des événements…</p>
                )}
                {!outboxLoading && !outboxError && (
                  <DataTable
                    caption="Événements d’outbox non acquittés"
                    columns={outboxColumns}
                    rows={outboxItems}
                    rowKey={(event) => event.id}
                    emptyTitle="Aucun événement en attente"
                    emptyDescription="Aucun résultat non acquitté n’a été retourné pour ce terminal."
                  />
                )}
                {outboxItems.length > 0 && (
                  <div className="section-stack">
                    <label className="field"><span className="field-label">Confirmer l’acquittement</span><span><input type="checkbox" checked={confirmAck} onChange={(event) => setConfirmAck(event.target.checked)} /> J’ai traité les résultats affichés. Les événements jusqu’au dernier élément chargé seront retirés de l’outbox en attente.</span></label>
                    <Button variant="quiet" disabled={mutationBusy || !confirmAck || !canAcknowledgeLoaded} onClick={acknowledgeOutbox}>{mutationBusy ? "Acquittement…" : "Acquitter les événements chargés"}</Button>
                  </div>
                )}
                {hasMoreOutbox && (
                  <Button
                    variant="quiet"
                    disabled={outboxLoading}
                    onClick={loadMoreOutbox}
                  >
                    {outboxLoading ? "Chargement…" : "Afficher la suite"}
                  </Button>
                )}
              </div>
            )}
          </SurfaceCard>
        </>
      )}
    </div>
  );
}
