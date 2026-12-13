"use client";

import { useRef, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { TextAreaField, TextField } from "../ui/form-fields.jsx";

function utcToday() {
  return new Date().toISOString().slice(0, 10);
}

export function FinancePaymentReversalForm({ api, payment, onSaved, onCancel }) {
  const [reversalDate, setReversalDate] = useState(utcToday);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const idempotency = useRef(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const signature = JSON.stringify({ reversalDate, reason });
    if (!idempotency.current || idempotency.current.signature !== signature) {
      idempotency.current = { signature, key: globalThis.crypto.randomUUID() };
    }
    try {
      const result = await api.reverseFinancePayment(payment.id, {
        reversalDate,
        reason,
        idempotencyKey: idempotency.current.key,
      });
      onSaved(result);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <LibraryFormPanel
      id="finance-payment-reversal-form"
      title="Annuler par contre-ecriture"
      description="Cette operation est irreversible: elle publie une ecriture inverse et conserve le paiement initial dans l'audit."
    >
      <form className="field-stack" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <TextField id="finance-payment-reversal-date" label="Date de contre-ecriture" type="date"
            value={reversalDate} onChange={(event) => { setReversalDate(event.target.value); idempotency.current = null; }} required />
          <p className="field-hint">Paiement d'origine: {payment.amount} {payment.currency} du {payment.paidOn}.</p>
        </div>
        <TextAreaField id="finance-payment-reversal-reason" label="Motif" minLength={1} maxLength={500}
          value={reason} onChange={(event) => { setReason(event.target.value); idempotency.current = null; }} required />
        <label className="checkbox-field" htmlFor="finance-payment-reversal-confirm">
          <input id="finance-payment-reversal-confirm" type="checkbox" checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)} required />
          <span>Je confirme la contre-ecriture de ce paiement.</span>
        </label>
        {error && <AlertMessage title="Annulation impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button id="finance-payment-reversal-submit" type="submit" disabled={busy || !confirmed || !reason.trim() || !reversalDate}>
            {busy ? "Contre-ecriture..." : "Publier la contre-ecriture"}
          </Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
