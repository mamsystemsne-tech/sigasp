"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { StatusBadge } from "../ui/status-badge.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { ReceiptForm } from "./ReceiptForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { dateStyle: "medium" });
}

export function ReceiptWorkspace() {
  const { api, user } = useAuth();
  const canReadOrders = hasPermission(user, "procurement:orders:read");
  const canCreateReceipt = hasPermission(user, "procurement:receipts:create");
  const canReadReceipts = hasPermission(user, "procurement:receipts:read");
  const canReadStock = hasPermission(user, "stock:read");

  const [orderPage, setOrderPage] = useState(1);
  const [orderPageData, setOrderPageData] = useState(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState(null);
  const [receiptPage, setReceiptPage] = useState(1);
  const [receipts, setReceipts] = useState(null);
  const [receiptsLoading, setReceiptsLoading] = useState(false);
  const [receiptsError, setReceiptsError] = useState(null);
  const [locations, setLocations] = useState([]);
  const [locationsPage, setLocationsPage] = useState(0);
  const [locationsTotalPages, setLocationsTotalPages] = useState(1);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState(null);
  const [loadingMoreLocations, setLoadingMoreLocations] = useState(false);
  const [receiptSubmitting, setReceiptSubmitting] = useState(false);
  const [receiptHistoryReload, setReceiptHistoryReload] = useState(0);
  const orderRequestId = useRef(0);

  const loadOrders = useCallback(async (page) => {
    if (!canReadOrders) return;
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      setOrderPageData(await api.listPurchaseOrders(page));
    } catch (requestError) {
      setOrdersError(describeApiError(requestError));
    } finally {
      setOrdersLoading(false);
    }
  }, [api, canReadOrders]);

  useEffect(() => {
    loadOrders(orderPage);
  }, [loadOrders, orderPage]);

  useEffect(() => {
    if (!canCreateReceipt || !canReadStock) {
      setLocations([]);
      setLocationsPage(0);
      setLocationsTotalPages(1);
      setLocationsError(canCreateReceipt
        ? { message: "La permission stock:read est requise pour choisir un emplacement." }
        : null);
      return;
    }

    let active = true;
    setLocationsLoading(true);
    setLocationsError(null);
    api.listLocations(1)
      .then((result) => {
        if (!active) return;
        setLocations(result.items.filter((location) => (
          location.is_active && !location.is_virtual
        )));
        setLocationsPage(1);
        setLocationsTotalPages(result.totalPages);
      })
      .catch((requestError) => {
        if (active) setLocationsError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setLocationsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canCreateReceipt, canReadStock]);

  async function loadMoreLocations() {
    if (loadingMoreLocations || locationsPage >= locationsTotalPages) return;
    const nextPage = locationsPage + 1;
    setLoadingMoreLocations(true);
    setLocationsError(null);
    try {
      const result = await api.listLocations(nextPage);
      setLocations((current) => {
        const knownIds = new Set(current.map((location) => location.id));
        return [
          ...current,
          ...result.items.filter((location) => (
            location.is_active && !location.is_virtual && !knownIds.has(location.id)
          )),
        ];
      });
      setLocationsPage(nextPage);
      setLocationsTotalPages(result.totalPages);
    } catch (requestError) {
      setLocationsError(describeApiError(requestError));
    } finally {
      setLoadingMoreLocations(false);
    }
  }

  async function selectOrder(orderId) {
    const requestId = orderRequestId.current + 1;
    orderRequestId.current = requestId;
    setSelectedOrderId(orderId);
    setSelectedOrder(null);
    setReceiptPage(1);
    setReceipts(null);
    setOrderError(null);
    setReceiptsError(null);
    setOrderLoading(true);

    const orderResult = await Promise.allSettled([api.getPurchaseOrder(orderId)]);
    if (requestId !== orderRequestId.current) return;
    if (orderResult[0].status === "rejected") {
      setOrderError(describeApiError(orderResult[0].reason));
      setOrderLoading(false);
      return;
    }
    setSelectedOrder(orderResult[0].value);
    setOrderLoading(false);

  }

  useEffect(() => {
    if (!selectedOrderId || !canReadReceipts) return;
    let active = true;
    setReceiptsLoading(true);
    setReceipts(null);
    setReceiptsError(null);
    api.listReceipts(selectedOrderId, receiptPage)
      .then((result) => {
        if (active) {
          setReceipts(result);
        }
      })
      .catch((requestError) => {
        if (active) setReceiptsError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setReceiptsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, canReadReceipts, receiptHistoryReload, receiptPage, selectedOrderId]);

  async function createReceipt(payload) {
    setReceiptSubmitting(true);
    try {
      const receipt = await api.createReceipt(selectedOrderId, payload);
      if (canReadReceipts) {
        setReceiptPage(1);
        setReceiptHistoryReload((current) => current + 1);
      }
      return receipt;
    } finally {
      setReceiptSubmitting(false);
    }
  }

  const orderColumns = [
    { key: "orderNumber", label: "Commande" },
    { key: "createdAt", label: "Créée le", render: (row) => formatDate(row.createdAt) },
    {
      key: "totalAmount",
      label: "Montant",
      render: (row) => `${row.totalAmount} ${row.currency}`,
    },
    {
      key: "action",
      label: "Action",
      render: (row) => (
        <Button
          variant="quiet"
          disabled={orderLoading || receiptSubmitting}
          aria-label={`Consulter la commande ${row.orderNumber}`}
          onClick={() => selectOrder(row.id)}
        >
          Consulter
        </Button>
      ),
    },
  ];

  const orderLineColumns = [
    { key: "lineNumber", label: "Ligne" },
    { key: "description", label: "Désignation" },
    { key: "quantity", label: "Quantité commandée" },
    { key: "unit", label: "Unité" },
    { key: "unitPrice", label: "Prix unitaire" },
  ];

  const receiptColumns = [
    { key: "receiptNumber", label: "Référence" },
    { key: "receivedOn", label: "Reçue le", render: (row) => formatDate(row.receivedOn) },
    { key: "createdAt", label: "Enregistrée le", render: (row) => formatDate(row.createdAt) },
  ];

  return (
    <div className="page-stack">
      <header className="page-heading">
        <p className="eyebrow">Procurement · Stock · Lots</p>
        <h1>Réceptions de commandes</h1>
        <p className="page-lede">
          Consultez une commande immuable et enregistrez une réception partielle.
          Le serveur reste l’autorité pour les permissions, les quantités, les lots
          et l’écriture atomique du Stock.
        </p>
      </header>

      <section id="orders" className="section-stack" aria-labelledby="orders-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">01 · Consultation</p>
            <h2 id="orders-title">Commandes d’achat</h2>
          </div>
          <StatusBadge>{orderPageData?.totalItems ?? "—"} commande(s)</StatusBadge>
        </div>

        {!canReadOrders && (
          <AlertMessage title="Permission requise">
            Votre compte doit posséder procurement:orders:read pour consulter les commandes.
          </AlertMessage>
        )}
        {ordersError && (
          <AlertMessage title="Commandes indisponibles" requestId={ordersError.requestId}>
            {ordersError.message}
          </AlertMessage>
        )}
        {ordersLoading && <p className="loading-note" role="status">Chargement des commandes…</p>}
        {canReadOrders && !ordersLoading && orderPageData && (
          <>
            <DataTable
              caption="Commandes d’achat"
              columns={orderColumns}
              rows={orderPageData.items}
              rowKey={(row) => row.id}
              emptyTitle="Aucune commande à afficher"
              emptyDescription="Les commandes apparaissent après attribution d’une offre."
            />
            <PaginationControls
              page={orderPageData.page}
              totalPages={orderPageData.totalPages}
              onChange={setOrderPage}
              disabled={ordersLoading || orderLoading || receiptSubmitting}
            />
          </>
        )}
      </section>

      {selectedOrderId && (
        <section id="order-detail" className="section-stack" aria-labelledby="order-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">02 · Détail</p>
              <h2 id="order-title">Détail de la commande</h2>
            </div>
            <Button
              variant="secondary"
              disabled={orderLoading || receiptSubmitting}
              onClick={() => {
                orderRequestId.current += 1;
                setSelectedOrderId("");
                setSelectedOrder(null);
                setReceiptPage(1);
                setReceipts(null);
              }}
            >
              Fermer le détail
            </Button>
          </div>
          {orderLoading && <p className="loading-note" role="status">Chargement du détail…</p>}
          {orderError && (
            <AlertMessage title="Détail indisponible" requestId={orderError.requestId}>
              {orderError.message}
            </AlertMessage>
          )}
          {selectedOrder && (
            <>
              <SurfaceCard title={selectedOrder.orderNumber}>
                <div className="order-summary">
                  <p><span>Fournisseur</span><strong>{selectedOrder.supplierName}</strong></p>
                  <p><span>Code fournisseur</span><strong>{selectedOrder.supplierCode}</strong></p>
                  <p><span>Total contractuel</span><strong>{selectedOrder.totalAmount} {selectedOrder.currency}</strong></p>
                  <p><span>Créée le</span><strong>{formatDate(selectedOrder.createdAt)}</strong></p>
                </div>
                <p className="field-hint">
                  Les lignes et le montant d’origine ne sont pas modifiables depuis ce parcours.
                  La quantité cumulée reçue est contrôlée par l’API.
                </p>
              </SurfaceCard>

              <SurfaceCard title="Lignes de commande">
                <DataTable
                  caption={`Lignes de la commande ${selectedOrder.orderNumber}`}
                  columns={orderLineColumns}
                  rows={selectedOrder.lines}
                  rowKey={(row) => row.id}
                  emptyTitle="Cette commande ne contient aucune ligne"
                  emptyDescription="Aucune réception ne peut être créée sans ligne."
                />
              </SurfaceCard>

              {canReadReceipts && (
                <SurfaceCard title="Historique des réceptions">
                  {receiptsError && (
                    <AlertMessage title="Historique indisponible" requestId={receiptsError.requestId}>
                      {receiptsError.message}
                    </AlertMessage>
                  )}
                  {receiptsLoading && (
                    <p className="loading-note" role="status">Chargement de l’historique…</p>
                  )}
                  {receipts && (
                    <>
                      <DataTable
                        caption={`Réceptions de la commande ${selectedOrder.orderNumber}`}
                        columns={receiptColumns}
                        rows={receipts.items}
                        rowKey={(row) => row.id}
                        emptyTitle="Aucune réception enregistrée"
                        emptyDescription="Les réceptions confirmées apparaîtront ici."
                      />
                      <PaginationControls
                        page={receipts.page}
                        totalPages={receipts.totalPages}
                        onChange={setReceiptPage}
                        disabled={receiptsLoading || receiptSubmitting}
                      />
                    </>
                  )}
                </SurfaceCard>
              )}

              {canCreateReceipt ? (
                <SurfaceCard title="Enregistrer une réception">
                  <p className="card-description">
                    Les réceptions sont append-only. Une correction destructive ou
                    une annulation n’est pas proposée par le contrat API.
                  </p>
                  <ReceiptForm
                    key={selectedOrder.id}
                    api={api}
                    order={selectedOrder}
                    locations={locations}
                    locationsError={locationsError}
                    loadingLocations={locationsLoading}
                    hasMoreLocations={locationsPage < locationsTotalPages}
                    loadingMoreLocations={loadingMoreLocations}
                    onLoadMoreLocations={loadMoreLocations}
                    onSubmit={createReceipt}
                  />
                </SurfaceCard>
              ) : (
                <AlertMessage title="Permission requise">
                  Votre compte doit posséder procurement:receipts:create pour enregistrer une réception.
                </AlertMessage>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
