"use client";

import { useEffect, useRef, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function SupplierInvoiceForm({ api, canReadWorkflow, onSaved, onCancel }) {
  const [orderPageNumber, setOrderPageNumber] = useState(1);
  const [orderPage, setOrderPage] = useState(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [order, setOrder] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [workflowDefinitions, setWorkflowDefinitions] = useState([]);
  const [workflowError, setWorkflowError] = useState(false);
  const [workflowDefinitionId, setWorkflowDefinitionId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(today);
  const [lineValues, setLineValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const idempotency = useRef(null);

  useEffect(() => {
    let active = true;
    setOrdersLoading(true);
    api.listPurchaseOrders(orderPageNumber)
      .then((result) => { if (active) setOrderPage(result); })
      .catch((requestError) => { if (active) setError(describeApiError(requestError)); })
      .finally(() => { if (active) setOrdersLoading(false); });
    return () => { active = false; };
  }, [api, orderPageNumber]);

  useEffect(() => {
    if (!selectedOrderId) {
      setOrder(null);
      return undefined;
    }
    let active = true;
    setOrderLoading(true);
    setOrder(null);
    api.getPurchaseOrder(selectedOrderId)
      .then((result) => {
        if (!active) return;
        setOrder(result);
        setLineValues(Object.fromEntries(result.lines.map((line) => [line.id, {
          include: false,
          quantityInvoiced: "",
          unitPrice: line.unitPrice,
        }])));
      })
      .catch((requestError) => { if (active) setError(describeApiError(requestError)); })
      .finally(() => { if (active) setOrderLoading(false); });
    return () => { active = false; };
  }, [api, selectedOrderId]);

  useEffect(() => {
    if (!canReadWorkflow) return undefined;
    let active = true;
    api.listWorkflowDefinitions()
      .then((result) => {
        if (active) setWorkflowDefinitions(result.filter((item) => item.subjectType === "SUPPLIER_INVOICE"));
      })
      .catch(() => { if (active) setWorkflowError(true); });
    return () => { active = false; };
  }, [api, canReadWorkflow]);

  function update(setter, value) {
    setter(value);
    setError(null);
    idempotency.current = null;
  }

  function updateLine(lineId, field, value) {
    setLineValues((current) => ({
      ...current,
      [lineId]: { ...current[lineId], [field]: value },
    }));
    setError(null);
    idempotency.current = null;
  }

  async function submit(event) {
    event.preventDefault();
    if (!order) return;
    const lines = order.lines.filter((line) => lineValues[line.id]?.include).map((line) => ({
      purchaseOrderLineId: line.id,
      quantityInvoiced: lineValues[line.id].quantityInvoiced,
      unitPrice: lineValues[line.id].unitPrice,
    }));
    if (lines.length === 0 || lines.some((line) => !line.quantityInvoiced || !line.unitPrice)) {
      setError({ message: "Sélectionnez au moins une ligne et indiquez sa quantité et son prix." });
      return;
    }
    const payload = {
      purchaseOrderId: order.id,
      invoiceNumber,
      invoiceDate,
      currency: order.currency,
      ...(workflowDefinitionId ? { exceptionApprovalDefinitionId: workflowDefinitionId } : {}),
      lines,
    };
    const signature = JSON.stringify(payload);
    if (!idempotency.current || idempotency.current.signature !== signature) {
      idempotency.current = { signature, key: globalThis.crypto.randomUUID() };
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.createSupplierInvoice({
        ...payload,
        idempotencyKey: idempotency.current.key,
      });
      onSaved(result);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LibraryFormPanel
      id="supplier-invoice-create-form"
      title="Enregistrer une facture fournisseur"
      description="Le rapprochement est vérifié par l’API à partir des quantités reçues et des prix commandés. Les montants sont transmis comme chaînes décimales."
    >
      <form className="field-stack" onSubmit={submit}>
        {error && <AlertMessage title="Création de facture impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-grid form-grid--two">
          <SelectField
            id="supplier-invoice-order-select"
            label="Commande fournisseur"
            value={selectedOrderId}
            onChange={(event) => update(setSelectedOrderId, event.target.value)}
            required
          >
            <option value="">Sélectionner une commande</option>
            {(orderPage?.items || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.orderNumber} — {item.supplierName} — {item.totalAmount} {item.currency}
              </option>
            ))}
          </SelectField>
          <div className="section-stack">
            <p className="field-hint" role="status">
              {ordersLoading ? "Chargement des commandes…" : `${orderPage?.totalItems ?? 0} commande(s) disponibles`}
            </p>
            <div className="button-row">
              <Button type="button" variant="secondary" disabled={ordersLoading || orderPageNumber <= 1}
                onClick={() => setOrderPageNumber((page) => page - 1)}>Commandes précédentes</Button>
              <Button type="button" variant="secondary" disabled={ordersLoading || orderPageNumber >= (orderPage?.totalPages || 1)}
                onClick={() => setOrderPageNumber((page) => page + 1)}>Commandes suivantes</Button>
            </div>
          </div>
          <TextField id="supplier-invoice-number" label="Numéro de facture" value={invoiceNumber}
            onChange={(event) => update(setInvoiceNumber, event.target.value)} maxLength={120} required />
          <TextField id="supplier-invoice-date" label="Date de facture" type="date" value={invoiceDate}
            onChange={(event) => update(setInvoiceDate, event.target.value)} required />
        </div>
        {orderLoading && <p role="status" className="loading-note">Chargement des lignes de commande…</p>}
        {order && (
          <fieldset className="field-stack library-form-panel__body">
            <legend>Lignes de facture — devise {order.currency}</legend>
            {order.lines.map((line, index) => {
              const value = lineValues[line.id] || {};
              return (
                <div className="form-grid form-grid--two" key={line.id}>
                  <label className="field">
                    <span className="field-label">Inclure la ligne {line.lineNumber}</span>
                    <span><input type="checkbox" checked={value.include || false}
                      onChange={(event) => updateLine(line.id, "include", event.target.checked)} /> {line.description}</span>
                    <span className="field-hint">Commandé : {line.quantity} {line.unit} à {line.unitPrice} {order.currency}</span>
                  </label>
                  <TextField id={`supplier-invoice-line-${index}-quantity`} label="Quantité facturée"
                    inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,3})?" value={value.quantityInvoiced || ""}
                    onChange={(event) => updateLine(line.id, "quantityInvoiced", event.target.value)}
                    disabled={!value.include} required={Boolean(value.include)} />
                  <TextField id={`supplier-invoice-line-${index}-price`} label="Prix unitaire facturé"
                    inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,4})?" value={value.unitPrice || ""}
                    onChange={(event) => updateLine(line.id, "unitPrice", event.target.value)}
                    disabled={!value.include} required={Boolean(value.include)} />
                </div>
              );
            })}
          </fieldset>
        )}
        {canReadWorkflow && (
          <SelectField id="supplier-invoice-workflow" label="Workflow d’approbation en cas d’écart"
            value={workflowDefinitionId} onChange={(event) => update(setWorkflowDefinitionId, event.target.value)}>
            <option value="">Aucun (rapprochement exact uniquement)</option>
            {workflowDefinitions.map((definition) => (
              <option key={definition.id} value={definition.id}>{definition.name} ({definition.code})</option>
            ))}
          </SelectField>
        )}
        {workflowError && <p className="field-hint" role="status">Workflows indisponibles; seuls les rapprochements exacts peuvent être soumis.</p>}
        {!canReadWorkflow && <p className="field-hint">Sans accès à la liste des Workflows fournisseur, cette saisie ne permet que les rapprochements exacts. L’API refusera tout écart non approuvé.</p>}
        <div className="button-row">
          <Button type="submit" disabled={submitting || ordersLoading || orderLoading || !order}>
            {submitting ? "Enregistrement…" : "Enregistrer la facture"}
          </Button>
          <Button type="button" variant="secondary" disabled={submitting} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
