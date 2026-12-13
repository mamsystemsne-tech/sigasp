"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

export function FinanceBudgetForm({ api, accounts, onSaved, onCancel }) {
  const eligibleAccounts = accounts.filter((account) => account.isActive && account.accountType === "expense");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [accountId, setAccountId] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createFinanceBudget({ code, name, accountId, periodStart, periodEnd, amount });
      onSaved();
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <LibraryFormPanel id="finance-budget-form" title="Créer un budget de charge"
      description="Les budgets sont immuables. Le serveur refuse les périodes qui se chevauchent pour un même compte.">
      <form className="field-stack" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <TextField id="finance-budget-code" label="Code" minLength={1} maxLength={40} value={code}
            onChange={(event) => setCode(event.target.value)} required />
          <TextField id="finance-budget-name" label="Nom" minLength={1} maxLength={180} value={name}
            onChange={(event) => setName(event.target.value)} required />
        </div>
        <SelectField id="finance-budget-create-account" label="Compte de charge" value={accountId}
          onChange={(event) => setAccountId(event.target.value)} required>
          <option value="">Choisir un compte actif</option>
          {eligibleAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}
        </SelectField>
        <div className="form-grid form-grid--two">
          <TextField id="finance-budget-start" label="Début de période" type="date" value={periodStart}
            onChange={(event) => setPeriodStart(event.target.value)} required />
          <TextField id="finance-budget-end" label="Fin de période" type="date" value={periodEnd}
            onChange={(event) => setPeriodEnd(event.target.value)} required />
        </div>
        <TextField id="finance-budget-amount" label="Plafond" type="text" inputMode="decimal"
          pattern="[0-9]{1,16}(\.[0-9]{1,2})?" hint="Montant positif avec au plus deux décimales."
          value={amount} onChange={(event) => setAmount(event.target.value)} required />
        {error && <AlertMessage title="Création du budget impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={busy || !code.trim() || !name.trim() || !accountId
            || !periodStart || !periodEnd || periodStart > periodEnd
            || !/^\d{1,16}(\.\d{1,2})?$/.test(amount) || /^0+(\.0{1,2})?$/.test(amount)}>
            {busy ? "Création…" : "Créer le budget"}
          </Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
