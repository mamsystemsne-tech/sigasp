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
import { TextAreaField } from "../ui/form-fields.jsx";
import { LotCreateForm } from "./LotCreateForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { dateStyle: "medium" });
}

export function LotsWorkspace() {
  const { api, user } = useAuth();
  const canReadLots = hasPermission(user, "lots:read");
  const canCreateLots = hasPermission(user, "lots:create");
  const canRecallLots = hasPermission(user, "lots:recall");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [referenceProducts, setReferenceProducts] = useState(null);
  const [referenceError, setReferenceError] = useState(null);
  const [recallReason, setRecallReason] = useState("");
  const [recallBusy, setRecallBusy] = useState(false);
  const [recallError, setRecallError] = useState(null);
  const [page, setPage] = useState(1);
  const [productId, setProductId] = useState("");
  const [status, setStatus] = useState("");
  const [expiresBefore, setExpiresBefore] = useState("");
  const [lotsPage, setLotsPage] = useState(null);
  const [lotsLoading, setLotsLoading] = useState(false);
  const [lotsError, setLotsError] = useState(null);
  const [selectedLot, setSelectedLot] = useState(null);
  const [locationId, setLocationId] = useState("");
  const [balanceLocationId, setBalanceLocationId] = useState("");
  const [balance, setBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState(null);

  useEffect(() => {
    if (!canReadLots) return undefined;

    let active = true;
    setLotsLoading(true);
    setLotsError(null);
    setLotsPage(null);
    api.listLots(productId.trim(), page, status, expiresBefore)
      .then((result) => {
        if (active) setLotsPage(result);
      })
      .catch((requestError) => {
        if (active) setLotsError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setLotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadLots, expiresBefore, page, productId, status, refreshKey]);

  useEffect(() => {
    if (!canCreateLots || !showCreate) return undefined;
    let active = true;
    setReferenceError(null);
    api.listStockProducts(1, "", 100).then((result) => {
      if (active) setReferenceProducts(result.items);
    }).catch((error) => {
      if (active) setReferenceError(describeApiError(error));
    });
    return () => { active = false; };
  }, [api, canCreateLots, showCreate]);

  useEffect(() => {
    if (!canReadLots || !selectedLot) return undefined;

    let active = true;
    setBalanceLoading(true);
    setBalanceError(null);
    setBalance(null);
    api.getLotBalance(selectedLot.id, balanceLocationId.trim())
      .then((result) => {
        if (active) setBalance(result);
      })
      .catch((requestError) => {
        if (active) setBalanceError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setBalanceLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, balanceLocationId, canReadLots, selectedLot]);

  const lotColumns = [
    { key: "lotNumber", label: "Numéro" },
    { key: "productSku", label: "SKU" },
    { key: "productName", label: "Produit" },
    {
      key: "expiresOn",
      label: "Expiration",
      render: (lot) => formatDate(lot.expiresOn),
    },
    {
      key: "status",
      label: "Statut",
      render: (lot) => (
        <StatusBadge variant={lot.status === "recalled" ? "danger" : "success"}>
          {lot.status === "recalled" ? "Rappelé" : "Actif"}
        </StatusBadge>
      ),
    },
    { key: "onHand", label: "En stock" },
    {
      key: "action",
      label: "Solde",
      render: (lot) => (
        <Button
          variant="quiet"
          aria-label={`Consulter le solde du lot ${lot.lotNumber}`}
          onClick={() => {
            setSelectedLot(lot);
            setLocationId("");
            setBalanceLocationId("");
            setBalance(null);
            setBalanceError(null);
          }}
        >
          Consulter
        </Button>
      ),
    },
  ];

  async function recallSelectedLot() {
    if (!selectedLot || selectedLot.status !== "active" || recallReason.trim().length < 3) return;
    setRecallBusy(true);
    setRecallError(null);
    try {
      await api.recallLot(selectedLot.id, { reason: recallReason.trim() });
      setSelectedLot({ ...selectedLot, status: "recalled", recallReason: recallReason.trim() });
      setRecallReason("");
      setStatus("recalled");
      setPage(1);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setRecallError(describeApiError(error));
    } finally {
      setRecallBusy(false);
    }
  }

  return (
    <div className="page-stack">
      <header id="lots" className="page-heading" aria-labelledby="lots-heading">
        <p className="eyebrow">Lots · traçabilité</p>
        <h2 id="lots-heading">Traçabilité des lots</h2>
        <p className="page-lede">
          Consultez les lots, leur statut, leur expiration et leur solde.
          La création est réservée aux produits déjà configurés pour le suivi par lot.
        </p>
        {canCreateLots && <Button onClick={() => setShowCreate(true)}>Créer un lot</Button>}
      </header>

      {showCreate && canCreateLots && <section className="section-stack" aria-label="Créer un lot">
        {referenceError && <AlertMessage title="Produits indisponibles" requestId={referenceError.requestId}>{referenceError.message}</AlertMessage>}
        {!referenceProducts && !referenceError && <p className="loading-note" role="status">Chargement des produits…</p>}
        {referenceProducts && <LotCreateForm api={api} products={referenceProducts}
          onCancel={() => setShowCreate(false)} onSaved={() => {
            setShowCreate(false);
            setPage(1);
            setStatus("active");
            setRefreshKey((value) => value + 1);
          }} />}
      </section>}

      {!canReadLots && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder lots:read pour consulter les lots et leurs soldes.
        </AlertMessage>
      )}

      {canReadLots && (
        <>
          <section className="section-stack" aria-labelledby="lots-list-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">01 · Catalogue</p>
                <h3 id="lots-list-title">Lots</h3>
              </div>
              <span>{lotsPage?.totalItems ?? "—"} lot(s)</span>
            </div>

            <div className="stock-filter-row">
              <label className="field" htmlFor="lots-product-filter">
                Produit (UUID)
                <input
                  id="lots-product-filter"
                  type="text"
                  value={productId}
                  onChange={(event) => {
                    setProductId(event.target.value);
                    setPage(1);
                  }}
                  maxLength={36}
                />
              </label>
              <label className="field" htmlFor="lots-status-filter">
                Statut
                <select
                  id="lots-status-filter"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tous</option>
                  <option value="active">Actifs</option>
                  <option value="recalled">Rappelés</option>
                </select>
              </label>
              <label className="field" htmlFor="lots-expiry-filter">
                Expire au plus tard
                <input
                  id="lots-expiry-filter"
                  type="date"
                  value={expiresBefore}
                  onChange={(event) => {
                    setExpiresBefore(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
            </div>

            {lotsError && (
              <AlertMessage title="Lots indisponibles" requestId={lotsError.requestId}>
                {lotsError.message}
              </AlertMessage>
            )}
            {lotsLoading && <p className="loading-note" role="status">Chargement des lots…</p>}
            {!lotsLoading && lotsPage && (
              <>
                <DataTable
                  caption="Liste des lots"
                  columns={lotColumns}
                  rows={lotsPage.items}
                  rowKey={(lot) => lot.id}
                  emptyTitle="Aucun lot à afficher"
                  emptyDescription="Les lots correspondant aux filtres apparaîtront ici."
                />
                <PaginationControls
                  page={lotsPage.page}
                  totalPages={lotsPage.totalPages}
                  onChange={setPage}
                  disabled={lotsLoading}
                />
              </>
            )}
          </section>

          {selectedLot && (
            <SurfaceCard title={`Solde du lot · ${selectedLot.lotNumber}`}>
              <p className="field-hint">
                {selectedLot.productSku} · {selectedLot.productName}
              </p>
              <label className="field" htmlFor="lots-location-filter">
                Emplacement (UUID, facultatif)
                <input
                  id="lots-location-filter"
                  type="text"
                  value={locationId}
                  onChange={(event) => setLocationId(event.target.value)}
                  maxLength={36}
                />
              </label>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setBalanceLocationId(locationId.trim())}
                disabled={balanceLoading}
              >
                Actualiser le solde
              </Button>
              {balanceLoading && <p className="loading-note" role="status">Chargement du solde…</p>}
              {balanceError && (
                <AlertMessage title="Solde indisponible" requestId={balanceError.requestId}>
                  {balanceError.message}
                </AlertMessage>
              )}
              {balance && (
                <output className="stock-balance" aria-label="Solde du lot">
                  <strong>{balance.balance}</strong>
                </output>
              )}
              {canRecallLots && selectedLot.status === "active" && (
                <section className="section-stack" aria-label="Rappeler ce lot">
                  <p className="field-hint">Le rappel est irréversible et bloque toute utilisation future de ce lot.</p>
                  <TextAreaField id="lot-recall-reason" label="Motif du rappel" minLength={3} maxLength={2000}
                    value={recallReason} onChange={(event) => setRecallReason(event.target.value)} required />
                  {recallError && <AlertMessage title="Rappel impossible" requestId={recallError.requestId}>{recallError.message}</AlertMessage>}
                  <Button variant="secondary" disabled={recallBusy || recallReason.trim().length < 3}
                    onClick={recallSelectedLot}>{recallBusy ? "Rappel…" : "Confirmer le rappel irréversible"}</Button>
                </section>
              )}
            </SurfaceCard>
          )}
        </>
      )}
    </div>
  );
}
