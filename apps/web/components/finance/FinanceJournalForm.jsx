"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextAreaField, TextField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function makeKey() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function cents(value) {
  if (!/^\d{1,16}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

function formatCents(value) {
  return `${value / 100n}.${(value % 100n).toString().padStart(2, "0")}`;
}

export function FinanceJournalForm({ api, accounts, onSaved, onCancel }) {
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10));
  const [currency, setCurrency] = useState("XOF");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState([
    { accountId: "", debit: "0.00", credit: "0.00", description: "" },
    { accountId: "", debit: "0.00", credit: "0.00", description: "" },
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const eligibleAccounts = accounts.filter((account) => account.isActive);
  const debits = lines.map((line) => cents(line.debit));
  const credits = lines.map((line) => cents(line.credit));
  const totalsValid = debits.every((amount) => amount !== null) && credits.every((amount) => amount !== null);
  const debitTotal = totalsValid ? debits.reduce((sum, amount) => sum + amount, 0n) : null;
  const creditTotal = totalsValid ? credits.reduce((sum, amount) => sum + amount, 0n) : null;
  const linesValid = totalsValid && lines.every((line, index) => (
    Boolean(line.accountId)
    && ((debits[index] > 0n && credits[index] === 0n) || (credits[index] > 0n && debits[index] === 0n))
  ));
  const balanced = totalsValid && debitTotal > 0n && debitTotal === creditTotal && linesValid;

  function updateLine(index, field, value) {
    setIdempotencyKey(makeKey());
    setLines((current) => current.map((line, position) => position === index ? { ...line, [field]: value } : line));
  }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      const entry = await api.createFinanceJournal({
        transactionDate,
        currency: currency.trim().toUpperCase(),
        description: description.trim(),
        idempotencyKey,
        lines: lines.map(({ accountId, debit, credit, description: lineDescription }) => ({
          accountId, debit, credit, description: lineDescription.trim(),
        })),
      });
      onSaved(entry);
    } catch (requestError) { setError(describeApiError(requestError)); }
    finally { setBusy(false); }
  }

  return <LibraryFormPanel id="finance-journal-form" title="Comptabiliser une écriture"
    description="L’écriture est immuable après validation. Les débits et crédits doivent être égaux et positifs; le serveur contrôle aussi les comptes, la devise, les budgets et l’idempotence.">
    <form id="finance-journal-entry-form" className="field-stack" onSubmit={submit}>
      <div className="form-grid form-grid--two">
        <TextField id="finance-journal-entry-date" label="Date comptable" type="date" value={transactionDate} onChange={(event) => { setTransactionDate(event.target.value); setIdempotencyKey(makeKey()); }} required />
        <TextField id="finance-journal-entry-currency" label="Devise ISO 4217" minLength={3} maxLength={3} pattern="[A-Za-z]{3}" value={currency} onChange={(event) => { setCurrency(event.target.value); setIdempotencyKey(makeKey()); }} required />
      </div>
      <TextAreaField id="finance-journal-entry-description" label="Libellé de l’écriture" maxLength={2000} value={description} onChange={(event) => { setDescription(event.target.value); setIdempotencyKey(makeKey()); }} required />
      <h4>Lignes comptables</h4>
      {lines.map((line, index) => <div className="form-grid form-grid--two" key={index}>
        <SelectField id={`finance-journal-account-${index}`} label={`Compte ligne ${index + 1}`} value={line.accountId} onChange={(event) => updateLine(index, "accountId", event.target.value)} required>
          <option value="">Choisir un compte actif</option>
          {eligibleAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name} ({account.accountType})</option>)}
        </SelectField>
        <TextField id={`finance-journal-debit-${index}`} label={`Débit ligne ${index + 1}`} inputMode="decimal" pattern="[0-9]{1,16}(\.[0-9]{1,2})?" value={line.debit} onChange={(event) => updateLine(index, "debit", event.target.value)} required />
        <TextField id={`finance-journal-credit-${index}`} label={`Crédit ligne ${index + 1}`} inputMode="decimal" pattern="[0-9]{1,16}(\.[0-9]{1,2})?" value={line.credit} onChange={(event) => updateLine(index, "credit", event.target.value)} required />
        <TextField id={`finance-journal-line-description-${index}`} label={`Libellé de ligne ${index + 1}`} maxLength={500} value={line.description} onChange={(event) => updateLine(index, "description", event.target.value)} />
        {lines.length > 2 && <Button type="button" variant="quiet" onClick={() => { setIdempotencyKey(makeKey()); setLines((current) => current.filter((_, position) => position !== index)); }}>Retirer la ligne {index + 1}</Button>}
      </div>)}
      <Button type="button" variant="secondary" disabled={lines.length >= 100} onClick={() => { setIdempotencyKey(makeKey()); setLines((current) => [...current, { accountId: "", debit: "0.00", credit: "0.00", description: "" }]); }}>Ajouter une ligne</Button>
      <p role="status">Total débit : {totalsValid ? `${formatCents(debitTotal)} ${currency}` : "montant invalide"} · Total crédit : {totalsValid ? `${formatCents(creditTotal)} ${currency}` : "montant invalide"}</p>
      {error && <AlertMessage title="Écriture refusée" requestId={error.requestId}>{error.message}</AlertMessage>}
      <div className="form-actions">
        <Button type="submit" disabled={busy || !transactionDate || !/^[A-Za-z]{3}$/.test(currency) || !description.trim() || !balanced}>{busy ? "Comptabilisation…" : "Comptabiliser l’écriture"}</Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  </LibraryFormPanel>;
}
