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
import { SupplierInvoiceForm } from "./SupplierInvoiceForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { dateStyle: "medium" });
}

function statusLabel(status) {
  switch (status) {
    case "matched":
      return "Rapprochée";
    case "exception_pending":
      return "Écart en attente";
    case "exception_accepted":
      return "Écart accepté";
    default:
      return status;
  }
}

function statusVariant(status) {
  if (status === "matched") return "success";
  if (status === "exception_pending") return "warning";
  if (status === "exception_accepted") return "danger";
  return "neutral";
}

function Reference({ value }) {
  return value ? <code>{value}</code> : "—";
}

export function SupplierInvoicesWorkspace() {
  const { api, user } = useAuth();
  const canReadInvoices = hasPermission(user, "procurement:invoices:read");
  const canCreateInvoice = hasPermission(user, "procurement:invoices:create");
  const canReadOrders = hasPermission(user, "procurement:orders:read");
  const canReadWorkflow = hasPermission(user, "workflow:read");
  const canAcceptInvoiceException = hasPermission(user, "procurement:invoices:exceptions:accept");
  const [pageNumber, setPageNumber] = useState(1);
  const [purchaseOrderId, setPurchaseOrderId] = useState("");
  const [draftPurchaseOrderId, setDraftPurchaseOrderId] = useState("");
  const [status, setStatus] = useState("");
  const [reload, setReload] = useState(0);
  const [invoicePage, setInvoicePage] = useState(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [invoiceDetail, setInvoiceDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [confirmExceptionAcceptance, setConfirmExceptionAcceptance] = useState(false);
  const [acceptanceBusy, setAcceptanceBusy] = useState(false);
  const [acceptanceError, setAcceptanceError] = useState(null);
  const [showCreateInvoice, setShowCreateInvoice] = useState(false);
  const [invoiceNotice, setInvoiceNotice] = useState("");

  function invoiceCreated(invoice) {
    setShowCreateInvoice(false);
    setSelectedInvoiceId(invoice.id);
    setInvoiceNotice(`Facture ${invoice.invoiceNumber} enregistrée (${statusLabel(invoice.status)}).`);
    setPageNumber(1);
    setReload((current) => current + 1);
  }

  async function acceptInvoiceException() {
    if (!confirmExceptionAcceptance || !invoiceDetail
      || invoiceDetail.status !== "exception_pending"
      || invoiceDetail.exceptionApprovalState !== "approved") return;
    setAcceptanceBusy(true);
    setAcceptanceError(null);
    try {
      const accepted = await api.acceptSupplierInvoiceException(invoiceDetail.id);
      setInvoiceDetail(accepted);
      setConfirmExceptionAcceptance(false);
      setReload((current) => current + 1);
    } catch (error) {
      setAcceptanceError(describeApiError(error));
    } finally {
      setAcceptanceBusy(false);
    }
  }

  useEffect(() => {
    if (!canReadInvoices) return undefined;
    let active = true;
    setListLoading(true);
    setListError(null);
    setInvoicePage(null);
    api.listSupplierInvoices(pageNumber, purchaseOrderId.trim(), status)
      .then((result) => {
        if (active) setInvoicePage(result);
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
  }, [api, canReadInvoices, pageNumber, purchaseOrderId, reload, status]);

  useEffect(() => {
    if (!canReadInvoices || !selectedInvoiceId) return undefined;
    let active = true;
    setDetailLoading(true);
    setDetailError(null);
    setInvoiceDetail(null);
    api.getSupplierInvoice(selectedInvoiceId)
      .then((result) => {
        if (active) setInvoiceDetail(result);
      })
      .catch((error) => {
        if (active) setDetailError(describeApiError(error));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, canReadInvoices, selectedInvoiceId]);

  const invoiceColumns = [
    { key: "invoiceNumber", label: "Facture" },
    { key: "invoiceDate", label: "Date", render: (invoice) => formatDate(invoice.invoiceDate) },
    { key: "purchaseOrderId", label: "Commande", render: (invoice) => <Reference value={invoice.purchaseOrderId} /> },
    { key: "totalAmount", label: "Montant" },
    { key: "currency", label: "Devise" },
    {
      key: "status",
      label: "Rapprochement",
      render: (invoice) => (
        <StatusBadge variant={statusVariant(invoice.status)}>
          {statusLabel(invoice.status)}
        </StatusBadge>
      ),
    },
    {
      key: "detail",
      label: "Détail",
      render: (invoice) => (
        <Button
          variant="quiet"
          disabled={detailLoading}
          aria-label={`Consulter la facture ${invoice.invoiceNumber}`}
          onClick={() => setSelectedInvoiceId(invoice.id)}
        >
          Consulter
        </Button>
      ),
    },
  ];

  const lineColumns = [
    { key: "lineNumber", label: "Ligne" },
    { key: "description", label: "Désignation" },
    { key: "quantityInvoiced", label: "Quantité facturée" },
    { key: "unitPrice", label: "Prix facturé" },
    { key: "orderedUnitPrice", label: "Prix commandé" },
    { key: "lineAmount", label: "Montant ligne" },
  ];

  return (
    <div className="page-stack">
      <header id="supplier-invoices" className="page-heading" aria-labelledby="supplier-invoices-heading">
        <p className="eyebrow">Procurement · consultation</p>
        <h2 id="supplier-invoices-heading">Factures fournisseurs</h2>
        <p className="page-lede">
          Consultez les factures rapprochées par l’API et les écarts de lignes
          par rapport aux commandes. Les montants restent ceux des chaînes
          décimales de l’API. L’acceptation d’un écart est disponible après
          approbation Workflow et confirmation par un utilisateur autorisé.
        </p>
      </header>

      {!canReadInvoices && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder procurement:invoices:read pour consulter les factures fournisseurs.
        </AlertMessage>
      )}

      {canReadInvoices && (
        <div className="section-stack">
        {invoiceNotice && <AlertMessage title="Facture enregistrée">{invoiceNotice}</AlertMessage>}
        {canCreateInvoice && canReadOrders && !showCreateInvoice && (
          <div className="section-heading">
            <span />
            <Button onClick={() => { setInvoiceNotice(""); setShowCreateInvoice(true); }}>
              Enregistrer une facture
            </Button>
          </div>
        )}
        {canCreateInvoice && !canReadOrders && (
          <p className="field-hint" role="status">
            La création de facture nécessite aussi l’accès à la lecture des commandes pour sélectionner une commande et ses lignes.
          </p>
        )}
        {showCreateInvoice && canCreateInvoice && canReadOrders && (
          <SupplierInvoiceForm api={api} canReadWorkflow={canReadWorkflow}
            onSaved={invoiceCreated} onCancel={() => setShowCreateInvoice(false)} />
        )}
        <section className="section-stack" aria-labelledby="supplier-invoices-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Rapprochement</p>
              <h3 id="supplier-invoices-title">Registre des factures</h3>
            </div>
            <span>{invoicePage?.totalItems ?? "—"} facture(s)</span>
          </div>

          <div className="stock-filter-row">
            <label className="field" htmlFor="supplier-invoice-status">
              État du rapprochement
              <select id="supplier-invoice-status" value={status} onChange={(event) => {
                setStatus(event.target.value);
                setPageNumber(1);
              }}>
                <option value="">Tous</option>
                <option value="matched">Rapprochée</option>
                <option value="exception_pending">Écart en attente</option>
                <option value="exception_accepted">Écart accepté</option>
              </select>
            </label>
            <label className="field" htmlFor="supplier-invoice-order">
              Identifiant de commande
              <input
                id="supplier-invoice-order"
                value={purchaseOrderId}
                maxLength={36}
                onChange={(event) => {
                  setDraftPurchaseOrderId(event.target.value);
                }}
              />
            </label>
            <Button
              variant="secondary"
              disabled={listLoading}
              onClick={() => {
                setPurchaseOrderId(draftPurchaseOrderId.trim());
                setPageNumber(1);
              }}
            >
              Filtrer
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
            <AlertMessage title="Factures indisponibles" requestId={listError.requestId}>
              {listError.message}
            </AlertMessage>
          )}
          {listLoading && (
            <p className="loading-note" role="status">Chargement des factures fournisseurs…</p>
          )}
          {!listLoading && invoicePage && (
            <>
              <DataTable
                caption="Factures fournisseurs"
                columns={invoiceColumns}
                rows={invoicePage.items}
                rowKey={(invoice) => invoice.id}
                emptyTitle="Aucune facture"
                emptyDescription="Aucune facture ne correspond aux filtres."
              />
              <PaginationControls
                page={invoicePage.page}
                totalPages={invoicePage.totalPages}
                onChange={setPageNumber}
                disabled={listLoading || detailLoading}
              />
            </>
          )}
        </section>
        </div>
      )}

      {selectedInvoiceId && canReadInvoices && (
        <SurfaceCard title="Détail de la facture fournisseur">
          {detailLoading && (
            <p className="loading-note" role="status">Chargement de la facture…</p>
          )}
          {detailError && (
            <AlertMessage title="Facture indisponible" requestId={detailError.requestId}>
              {detailError.message}
            </AlertMessage>
          )}
          {invoiceDetail && (
            <div className="section-stack">
              <div className="form-grid form-grid--two">
                <p><strong>Facture</strong><br />{invoiceDetail.invoiceNumber}</p>
                <p><strong>Date</strong><br />{formatDate(invoiceDetail.invoiceDate)}</p>
                <p><strong>Commande</strong><br /><Reference value={invoiceDetail.purchaseOrderId} /></p>
                <p><strong>Fournisseur</strong><br /><Reference value={invoiceDetail.supplierId} /></p>
                <p><strong>Total</strong><br />{invoiceDetail.totalAmount} {invoiceDetail.currency}</p>
                <p>
                  <strong>État du rapprochement</strong><br />
                  <StatusBadge variant={statusVariant(invoiceDetail.status)}>
                    {statusLabel(invoiceDetail.status)}
                  </StatusBadge>
                </p>
                <p><strong>État de l’approbation liée</strong><br />{invoiceDetail.exceptionApprovalState || "—"}</p>
                <p><strong>Instance Workflow liée</strong><br /><Reference value={invoiceDetail.exceptionApprovalInstanceId} /></p>
              </div>
              <DataTable
                caption="Lignes et comparaison de la facture"
                columns={lineColumns}
                rows={invoiceDetail.lines}
                rowKey={(line) => line.id}
                emptyTitle="Aucune ligne de facture"
                emptyDescription="Aucune ligne n’a été retournée par l’API."
              />
              {acceptanceError && <AlertMessage title="Acceptation impossible" requestId={acceptanceError.requestId}>{acceptanceError.message}</AlertMessage>}
              {canAcceptInvoiceException && invoiceDetail.status === "exception_pending"
                && invoiceDetail.exceptionApprovalState === "approved" && (
                <div className="section-stack">
                  <label className="field"><span className="field-label">Confirmer l’acceptation</span><span><input type="checkbox" checked={confirmExceptionAcceptance} onChange={(event) => setConfirmExceptionAcceptance(event.target.checked)} /> J’accepte l’écart de cette facture après approbation Workflow.</span></label>
                  <Button disabled={acceptanceBusy || !confirmExceptionAcceptance} onClick={acceptInvoiceException}>{acceptanceBusy ? "Acceptation…" : "Accepter l’écart"}</Button>
                </div>
              )}
            </div>
          )}
        </SurfaceCard>
      )}
    </div>
  );
}
