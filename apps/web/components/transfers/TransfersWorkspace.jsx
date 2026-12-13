"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { StatusBadge } from "../ui/status-badge.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { TransferCommandForm } from "./TransferCommandForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function statusLabel(status) {
  const labels = {
    pending: "En attente",
    completed: "Terminé",
    cancelled: "Annulé",
  };
  return labels[status] || status;
}

function statusVariant(status) {
  if (status === "pending") return "warning";
  if (status === "completed") return "success";
  if (status === "cancelled") return "danger";
  return "neutral";
}

function Reference({ value }) {
  return value ? <code>{value}</code> : "—";
}

export function TransfersWorkspace() {
  const { api, user } = useAuth();
  const canReadTransfers = hasPermission(user, "transfers:read");
  const canCreate = hasPermission(user, "transfers:create");
  const canExecute = hasPermission(user, "transfers:execute");
  const canCancel = hasPermission(user, "transfers:cancel");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [transfersPage, setTransfersPage] = useState(null);
  const [transfersLoading, setTransfersLoading] = useState(false);
  const [transfersError, setTransfersError] = useState(null);
  const [selectedTransferId, setSelectedTransferId] = useState(null);
  const [transferDetail, setTransferDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [referenceData, setReferenceData] = useState(null);
  const [referenceError, setReferenceError] = useState(null);
  const [command, setCommand] = useState(null);
  const [commandBusy, setCommandBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!canReadTransfers) return undefined;

    let active = true;
    setTransfersLoading(true);
    setTransfersError(null);
    setTransfersPage(null);
    api.listTransfers(page, status)
      .then((result) => {
        if (active) setTransfersPage(result);
      })
      .catch((requestError) => {
        if (active) setTransfersError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setTransfersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadTransfers, page, status, refreshKey]);

  useEffect(() => {
    if (!canCreate || !showCreate) return undefined;
    let active = true;
    setReferenceError(null);
    Promise.all([
      api.listStockLocations(1, "true", 100),
      api.listStockProducts(1, "", 100),
      api.listLots("", 1, "active", "", 100),
    ]).then(([locations, products, lots]) => {
      if (active) setReferenceData({ locations: locations.items, products: products.items, lots: lots.items });
    }).catch((error) => {
      if (active) setReferenceError(describeApiError(error));
    });
    return () => { active = false; };
  }, [api, canCreate, showCreate]);

  useEffect(() => {
    if (!canReadTransfers || !selectedTransferId) return undefined;

    let active = true;
    setDetailLoading(true);
    setDetailError(null);
    setTransferDetail(null);
    api.getTransfer(selectedTransferId)
      .then((result) => {
        if (active) setTransferDetail(result);
      })
      .catch((requestError) => {
        if (active) setDetailError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadTransfers, selectedTransferId, refreshKey]);

  async function runCommand() {
    if (!command || commandBusy) return;
    setCommandBusy(true);
    setNotice("");
    try {
      const action = command === "execute" ? api.executeTransfer : api.cancelTransfer;
      await action.call(api, selectedTransferId);
      setNotice(command === "execute" ? "Transfert exécuté." : "Transfert annulé.");
      setCommand(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setDetailError(describeApiError(error));
    } finally {
      setCommandBusy(false);
    }
  }

  const transferColumns = [
    { key: "id", label: "Référence", render: (transfer) => <Reference value={transfer.id} /> },
    {
      key: "status",
      label: "Statut",
      render: (transfer) => (
        <StatusBadge variant={statusVariant(transfer.status)}>
          {statusLabel(transfer.status)}
        </StatusBadge>
      ),
    },
    {
      key: "source",
      label: "Source",
      render: (transfer) => (
        <>
          <Reference value={transfer.warehouseId} />
          <br />
          <Reference value={transfer.sourceLocationId} />
        </>
      ),
    },
    {
      key: "destination",
      label: "Destination",
      render: (transfer) => (
        <>
          <Reference value={transfer.destinationWarehouseId} />
          <br />
          <Reference value={transfer.destinationLocationId} />
        </>
      ),
    },
    { key: "reason", label: "Motif" },
    {
      key: "createdAt",
      label: "Créé le",
      render: (transfer) => formatDateTime(transfer.createdAt),
    },
    {
      key: "action",
      label: "Détail",
      render: (transfer) => (
        <Button
          variant="quiet"
          aria-label={`Consulter le transfert ${transfer.id}`}
          onClick={() => {
            setSelectedTransferId(transfer.id);
            setTransferDetail(null);
            setDetailError(null);
          }}
        >
          Consulter
        </Button>
      ),
    },
  ];

  const lineColumns = [
    { key: "productId", label: "Produit", render: (line) => <Reference value={line.productId} /> },
    {
      key: "lot",
      label: "Lot",
      render: (line) => line.lotNumber || <Reference value={line.lotId} />,
    },
    { key: "quantity", label: "Quantité" },
    { key: "createdAt", label: "Ajoutée le", render: (line) => formatDateTime(line.createdAt) },
  ];

  return (
    <div className="page-stack">
      <header id="transfers" className="page-heading" aria-labelledby="transfers-heading">
        <p className="eyebrow">Transferts · consultation</p>
        <h2 id="transfers-heading">Transferts de stock</h2>
        <p className="page-lede">
          Consultez les transferts immédiats entre emplacements, leurs états et
          leurs lignes. Cet écran est en lecture seule : aucune création,
          exécution ou annulation n’est proposée. Les références affichées sont
          les identifiants fournis par l’API, sans enrichissement inter-module.
        </p>
        {canCreate && <Button onClick={() => { setShowCreate(true); setNotice(""); }}>Nouveau transfert</Button>}
      </header>

      {notice && <AlertMessage title="Opération terminée">{notice}</AlertMessage>}
      {showCreate && canCreate && (
        <section className="section-stack" aria-label="Créer un transfert">
          {referenceError && <AlertMessage title="Références indisponibles" requestId={referenceError.requestId}>{referenceError.message}</AlertMessage>}
          {!referenceData && !referenceError && <p className="loading-note" role="status">Chargement des références…</p>}
          {referenceData && <TransferCommandForm api={api} {...referenceData}
            onCancel={() => setShowCreate(false)} onSaved={(result) => {
              setShowCreate(false);
              setSelectedTransferId(result.id);
              setNotice("Transfert créé en attente d’exécution.");
              setRefreshKey((value) => value + 1);
            }} />}
        </section>
      )}

      {!canReadTransfers && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder transfers:read pour consulter les transferts.
        </AlertMessage>
      )}

      {canReadTransfers && (
        <>
          <section className="section-stack" aria-labelledby="transfers-list-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">01 · Registre</p>
                <h3 id="transfers-list-title">Transferts</h3>
              </div>
              <span>{transfersPage?.totalItems ?? "—"} transfert(s)</span>
            </div>

            <label className="field stock-operation-filter" htmlFor="transfer-status-filter">
              Filtrer par statut
              <select
                id="transfer-status-filter"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                  setSelectedTransferId(null);
                  setTransferDetail(null);
                }}
              >
                <option value="">Tous</option>
                <option value="pending">En attente</option>
                <option value="completed">Terminés</option>
                <option value="cancelled">Annulés</option>
              </select>
            </label>

            {transfersError && (
              <AlertMessage title="Transferts indisponibles" requestId={transfersError.requestId}>
                {transfersError.message}
              </AlertMessage>
            )}
            {transfersLoading && (
              <p className="loading-note" role="status">Chargement des transferts…</p>
            )}
            {!transfersLoading && transfersPage && (
              <>
                <DataTable
                  caption="Liste des transferts"
                  columns={transferColumns}
                  rows={transfersPage.items}
                  rowKey={(transfer) => transfer.id}
                  emptyTitle="Aucun transfert à afficher"
                  emptyDescription="Les transferts correspondant au filtre apparaîtront ici."
                />
                <PaginationControls
                  page={transfersPage.page}
                  totalPages={transfersPage.totalPages}
                  onChange={setPage}
                  disabled={transfersLoading}
                />
              </>
            )}
          </section>

          {selectedTransferId && (
            <SurfaceCard title="Détail du transfert">
              {detailLoading && (
                <p className="loading-note" role="status">Chargement du détail…</p>
              )}
              {detailError && (
                <AlertMessage title="Détail indisponible" requestId={detailError.requestId}>
                  {detailError.message}
                </AlertMessage>
              )}
              {transferDetail && (
                <div className="section-stack">
                  <div className="form-grid form-grid--two">
                    <p><strong>Référence</strong><br /><Reference value={transferDetail.id} /></p>
                    <p>
                      <strong>Statut</strong><br />
                      <StatusBadge variant={statusVariant(transferDetail.status)}>
                        {statusLabel(transferDetail.status)}
                      </StatusBadge>
                    </p>
                    <p><strong>Entrepôt source</strong><br /><Reference value={transferDetail.warehouseId} /></p>
                    <p><strong>Emplacement source</strong><br /><Reference value={transferDetail.sourceLocationId} /></p>
                    <p>
                      <strong>Entrepôt destination</strong><br />
                      <Reference value={transferDetail.destinationWarehouseId} />
                    </p>
                    <p>
                      <strong>Emplacement destination</strong><br />
                      <Reference value={transferDetail.destinationLocationId} />
                    </p>
                    <p><strong>Créé par</strong><br /><Reference value={transferDetail.createdBy} /></p>
                    <p><strong>Créé le</strong><br />{formatDateTime(transferDetail.createdAt)}</p>
                    <p><strong>Mis à jour le</strong><br />{formatDateTime(transferDetail.updatedAt)}</p>
                    <p><strong>Exécuté le</strong><br />{formatDateTime(transferDetail.executedAt)}</p>
                    <p><strong>Annulé le</strong><br />{formatDateTime(transferDetail.cancelledAt)}</p>
                    <p><strong>Motif</strong><br />{transferDetail.reason}</p>
                  </div>

                  <section className="section-stack" aria-labelledby="transfer-lines-title">
                    <h3 id="transfer-lines-title">Lignes</h3>
                    <DataTable
                      caption="Lignes du transfert"
                      columns={lineColumns}
                      rows={transferDetail.lines}
                      rowKey={(line) => line.id}
                      emptyTitle="Aucune ligne à afficher"
                      emptyDescription="Ce transfert ne contient aucune ligne."
                    />
                  </section>

                  <section className="section-stack" aria-labelledby="transfer-workflows-title">
                    <h3 id="transfer-workflows-title">Approbations liées</h3>
                    {transferDetail.workflowInstances.length ? (
                      <ul>
                        {transferDetail.workflowInstances.map((instance) => (
                          <li key={instance.id}>
                            Workflow <Reference value={instance.definitionId} /> · état {instance.state}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>Aucun workflow d’approbation lié.</p>
                    )}
                  </section>
                  {transferDetail.status === "pending" && (canExecute || canCancel) && (
                    <section className="section-stack" aria-label="Actions du transfert">
                      {!command ? <div className="form-actions">
                        {canExecute && <Button onClick={() => setCommand("execute")}>Exécuter le transfert</Button>}
                        {canCancel && <Button variant="secondary" onClick={() => setCommand("cancel")}>Annuler le transfert</Button>}
                      </div> : <div className="section-stack" role="group" aria-label="Confirmation de l’action">
                        <p>{command === "execute"
                          ? "Confirmez le déplacement immédiat du stock. L’API revalide les soldes et applique les mouvements de façon atomique."
                          : "Confirmez l’annulation du transfert en attente."}</p>
                        <div className="form-actions">
                          <Button disabled={commandBusy} onClick={runCommand}>{commandBusy ? "Traitement…" : "Confirmer"}</Button>
                          <Button variant="secondary" disabled={commandBusy} onClick={() => setCommand(null)}>Retour</Button>
                        </div>
                      </div>}
                    </section>
                  )}
                </div>
              )}
            </SurfaceCard>
          )}
        </>
      )}
    </div>
  );
}
