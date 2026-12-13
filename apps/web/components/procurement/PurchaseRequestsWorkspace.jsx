"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { PurchaseRequestForm } from "./PurchaseRequestForm.jsx";
import { PurchaseQuoteForm } from "./PurchaseQuoteForm.jsx";
import { PurchaseAwardForm } from "./PurchaseAwardForm.jsx";
import { StatusBadge } from "../ui/status-badge.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { dateStyle: "medium", timeZone: "UTC" });
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function requestStatusLabel(status) {
  switch (status) {
    case "open":
      return "Ouverte";
    case "awarded":
      return "Attribuée";
    default:
      return status;
  }
}

function requestStatusVariant(status) {
  if (status === "awarded") return "success";
  if (status === "open") return "warning";
  return "neutral";
}

function quoteStatusLabel(status) {
  switch (status) {
    case "submitted":
      return "Soumise";
    case "awarded":
      return "Attribuée";
    case "rejected":
      return "Écartée";
    default:
      return status;
  }
}

function quoteStatusVariant(status) {
  if (status === "awarded") return "success";
  if (status === "rejected") return "danger";
  return "neutral";
}

export function PurchaseRequestsWorkspace() {
  const { api, user } = useAuth();
  const canReadRequests = hasPermission(user, "procurement:read");
  const canCreateRequests = hasPermission(user, "procurement:requests:create");
  const canCreateQuotes = hasPermission(user, "procurement:quotes:create");
  const canAwardQuotes = hasPermission(user, "procurement:award");
  const [pageNumber, setPageNumber] = useState(1);
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const [status, setStatus] = useState("");
  const [reload, setReload] = useState(0);
  const [requestPage, setRequestPage] = useState(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState(null);
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [requestDetail, setRequestDetail] = useState(null);
  const [quoteComparison, setQuoteComparison] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [comparisonError, setComparisonError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createMessage, setCreateMessage] = useState("");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [detailReload, setDetailReload] = useState(0);

  useEffect(() => {
    if (!canReadRequests) return undefined;
    let active = true;
    setListLoading(true);
    setListError(null);
    setRequestPage(null);
    api.listPurchaseRequests(pageNumber, status, search)
      .then((result) => {
        if (active) setRequestPage(result);
      })
      .catch((error) => {
        if (active) setListError(describeApiError(error));
      })
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, canReadRequests, pageNumber, reload, search, status]);

  useEffect(() => {
    if (!canReadRequests || !selectedRequestId) return undefined;
    let active = true;
    setDetailLoading(true);
    setDetailError(null);
    setComparisonError(null);
    setRequestDetail(null);
    setQuoteComparison(null);
    Promise.allSettled([
      api.getPurchaseRequest(selectedRequestId),
      api.getPurchaseRequestQuoteComparison(selectedRequestId),
    ]).then(([requestResult, comparisonResult]) => {
      if (!active) return;
      if (requestResult.status === "fulfilled") {
        setRequestDetail(requestResult.value);
      } else {
        setDetailError(describeApiError(requestResult.reason));
      }
      if (comparisonResult.status === "fulfilled") {
        setQuoteComparison(comparisonResult.value);
      } else {
        setComparisonError(describeApiError(comparisonResult.reason));
      }
    }).finally(() => {
      if (active) setDetailLoading(false);
    });
    return () => {
      active = false;
    };
  }, [api, canReadRequests, detailReload, selectedRequestId]);

  const requestColumns = [
    { key: "code", label: "Référence" },
    { key: "title", label: "Demande" },
    {
      key: "status",
      label: "État",
      render: (request) => (
        <StatusBadge variant={requestStatusVariant(request.status)}>
          {requestStatusLabel(request.status)}
        </StatusBadge>
      ),
    },
    { key: "approvalState", label: "Approbation", render: (request) => request.approvalState || "—" },
    { key: "createdAt", label: "Créée le", render: (request) => formatDateTime(request.createdAt) },
    {
      key: "detail",
      label: "Détail",
      render: (request) => (
        <Button
          variant="quiet"
          disabled={detailLoading}
          aria-label={`Consulter la demande ${request.code}`}
          onClick={() => {
            setQuoteMessage("");
            setSelectedRequestId(request.id);
          }}
        >
          Consulter
        </Button>
      ),
    },
  ];

  const requestLineColumns = [
    { key: "lineNumber", label: "Ligne" },
    { key: "description", label: "Désignation" },
    { key: "quantity", label: "Quantité" },
    { key: "unit", label: "Unité" },
    { key: "estimatedUnitPrice", label: "Prix estimé unitaire", render: (line) => line.estimatedUnitPrice ?? "—" },
  ];

  const quoteLineColumns = [
    { key: "lineNumber", label: "Ligne" },
    { key: "description", label: "Désignation" },
    { key: "quantity", label: "Quantité" },
    { key: "unitPrice", label: "Prix unitaire" },
    { key: "lineTotal", label: "Total ligne" },
  ];

  return (
    <div className="page-stack">
      <header id="purchase-requests" className="page-heading" aria-labelledby="purchase-requests-heading">
        <p className="eyebrow">Procurement · consultation</p>
        <h2 id="purchase-requests-heading">Demandes d’achat</h2>
        <p className="page-lede">Consultation des demandes et depot d'offres pour les roles autorises. L'attribution reste soumise aux gardes serveur et au workflow associe.</p>
      </header>

      {!canReadRequests && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder procurement:read pour consulter les demandes d’achat et les offres.
        </AlertMessage>
      )}

      {canReadRequests && (
        <section className="section-stack" aria-labelledby="purchase-requests-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Consultation</p>
              <h3 id="purchase-requests-title">Registre des demandes</h3>
            </div>
            <span>{requestPage?.totalItems ?? "—"} demande(s)</span>
            {canCreateRequests && !showCreateForm && (
              <Button type="button" onClick={() => {
                setCreateMessage("");
                setShowCreateForm(true);
              }}>Nouvelle demande</Button>
            )}
          </div>

          {createMessage && <p className="success-note" role="status">{createMessage}</p>}
          {showCreateForm && canCreateRequests && (
            <PurchaseRequestForm
              api={api}
              canReadStock={hasPermission(user, "stock:read")}
              onCancel={() => setShowCreateForm(false)}
              onSaved={(_request, message) => {
                setCreateMessage(message);
                setShowCreateForm(false);
                setSelectedRequestId("");
                setPageNumber(1);
                setReload((current) => current + 1);
              }}
            />
          )}

          <div className="stock-filter-row">
            <label className="field" htmlFor="purchase-request-status">
              État de la demande
              <select id="purchase-request-status" value={status} onChange={(event) => {
                setStatus(event.target.value);
                setPageNumber(1);
              }}>
                <option value="">Tous</option>
                <option value="open">Ouverte</option>
                <option value="awarded">Attribuée</option>
              </select>
            </label>
            <label className="field" htmlFor="purchase-request-search">
              Code ou titre
              <input
                id="purchase-request-search"
                value={draftSearch}
                maxLength={120}
                onChange={(event) => setDraftSearch(event.target.value)}
              />
            </label>
            <Button
              variant="secondary"
              disabled={listLoading}
              onClick={() => {
                setSearch(draftSearch.trim());
                setPageNumber(1);
                setSelectedRequestId("");
              }}
            >
              Filtrer les demandes
            </Button>
            <Button
              variant="secondary"
              disabled={listLoading}
              onClick={() => setReload((current) => current + 1)}
            >
              Actualiser
            </Button>
          </div>

          {listError && (
            <AlertMessage title="Demandes indisponibles" requestId={listError.requestId}>
              {listError.message}
            </AlertMessage>
          )}
          {listLoading && (
            <p className="loading-note" role="status">Chargement des demandes d’achat…</p>
          )}
          {!listLoading && requestPage && (
            <>
              <DataTable
                caption="Demandes d’achat"
                columns={requestColumns}
                rows={requestPage.items}
                rowKey={(request) => request.id}
                emptyTitle="Aucune demande"
                emptyDescription="Aucune demande ne correspond aux filtres."
              />
              <PaginationControls
                page={requestPage.page}
                totalPages={requestPage.totalPages}
                onChange={setPageNumber}
                disabled={listLoading || detailLoading}
              />
            </>
          )}
        </section>
      )}

      {selectedRequestId && canReadRequests && (
        <SurfaceCard title="Détail de la demande d’achat">
          {detailLoading && (
            <p className="loading-note" role="status">Chargement de la demande et des offres…</p>
          )}
          {detailError && (
            <AlertMessage title="Demande indisponible" requestId={detailError.requestId}>
              {detailError.message}
            </AlertMessage>
          )}
          {requestDetail && (
            <div className="section-stack">
              <div className="form-grid form-grid--two">
                <p><strong>Référence</strong><br />{requestDetail.code}</p>
                <p><strong>Intitulé</strong><br />{requestDetail.title}</p>
                <p><strong>État</strong><br />
                  <StatusBadge variant={requestStatusVariant(requestDetail.status)}>
                    {requestStatusLabel(requestDetail.status)}
                  </StatusBadge>
                </p>
                <p><strong>Devise</strong><br />{requestDetail.currency}</p>
                <p><strong>Échéance demandée</strong><br />{formatDate(requestDetail.requiredBy)}</p>
                <p><strong>État de l’approbation liée</strong><br />{requestDetail.approvalState || "—"}</p>
                <p><strong>Commande attribuée</strong><br />{requestDetail.purchaseOrderNumber || "—"}</p>
                <p><strong>Créée le</strong><br />{formatDateTime(requestDetail.createdAt)}</p>
              </div>
              {requestDetail.description && <p>{requestDetail.description}</p>}
              <DataTable
                caption="Lignes de la demande d’achat"
                columns={requestLineColumns}
                rows={requestDetail.lines}
                rowKey={(line) => line.id}
                emptyTitle="Aucune ligne"
                emptyDescription="Aucune ligne n’a été retournée par l’API."
              />
              {quoteMessage && <p className="success-note" role="status">{quoteMessage}</p>}
              {canCreateQuotes && requestDetail.status === "open" && quoteComparison && (
                <PurchaseQuoteForm
                  api={api}
                  request={requestDetail}
                  existingSupplierIds={quoteComparison.quotes.map((quote) => quote.supplierId)}
                  onSaved={() => {
                    setQuoteMessage("Offre deposee.");
                    setDetailReload((current) => current + 1);
                  }}
                />
              )}
              {requestDetail.status === "awarded" && requestDetail.purchaseOrderNumber && (
                <p className="success-note" role="status">
                  Commande créée : {requestDetail.purchaseOrderNumber}
                </p>
              )}
              {canAwardQuotes && requestDetail.status === "open" && quoteComparison && (
                requestDetail.approvalInstanceId && requestDetail.approvalState !== "approved" ? (
                  <AlertMessage title="Approbation requise">
                    L'approbation associee a cette demande doit etre approuvee avant son attribution.
                  </AlertMessage>
                ) : (
                  <PurchaseAwardForm
                    api={api}
                    requestId={requestDetail.id}
                    quotes={quoteComparison.quotes}
                    onSaved={() => {
                      setQuoteMessage("Offre attribuée; la commande a été créée.");
                      setDetailReload((current) => current + 1);
                      setReload((current) => current + 1);
                    }}
                  />
                )
              )}
            </div>
          )}
          {comparisonError && (
            <AlertMessage title="Comparaison des offres indisponible" requestId={comparisonError.requestId}>
              {comparisonError.message}
            </AlertMessage>
          )}
          {quoteComparison && (
            <section className="section-stack" aria-labelledby="quote-comparison-title">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">02 · Offres reçues</p>
                  <h3 id="quote-comparison-title">Comparaison des offres</h3>
                </div>
                <span>{quoteComparison.quotes.length} offre(s)</span>
              </div>
              {quoteComparison.quotes.length === 0 && (
                <p className="loading-note">Aucune offre n’a été retournée pour cette demande.</p>
              )}
              {quoteComparison.quotes.map((quote) => (
                <SurfaceCard key={quote.id} title={`Offre ${quote.quoteReference}`}>
                  <div className="section-stack">
                    <div className="form-grid form-grid--two">
                      <p><strong>Fournisseur</strong><br />{quote.supplierCode} · {quote.supplierName}</p>
                      <p><strong>État</strong><br />
                        <StatusBadge variant={quoteStatusVariant(quote.status)}>
                          {quoteStatusLabel(quote.status)}
                        </StatusBadge>
                      </p>
                      <p><strong>Total retourné par l’API</strong><br />{quote.totalAmount} {quote.currency}</p>
                      <p><strong>Délai de livraison</strong><br />{quote.deliveryDays} jour(s)</p>
                    </div>
                    <DataTable
                      caption={`Lignes de l’offre ${quote.quoteReference}`}
                      columns={quoteLineColumns}
                      rows={quote.lines}
                      rowKey={(line) => line.requestLineId}
                      emptyTitle="Aucune ligne d’offre"
                      emptyDescription="Aucune ligne n’a été retournée par l’API."
                    />
                  </div>
                </SurfaceCard>
              ))}
            </section>
          )}
        </SurfaceCard>
      )}
    </div>
  );
}
