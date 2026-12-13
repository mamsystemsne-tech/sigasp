"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";

function utcToday() {
  return new Date().toISOString().slice(0, 10);
}

export function FinancePaymentForm({ api, onSaved, onCancel }) {
  const [direction, setDirection] = useState("outgoing");
  const [paidOn, setPaidOn] = useState(utcToday);
  const [currency, setCurrency] = useState("XOF");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [cashAccountId, setCashAccountId] = useState("");
  const [counterAccountId, setCounterAccountId] = useState("");
  const [budgetId, setBudgetId] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingBudgets, setLoadingBudgets] = useState(false);
  const [referenceError, setReferenceError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const idempotency = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingAccounts(true);
    setReferenceError(null);
    Promise.all(["asset", "expense", "liability", "revenue"].map((type) => (
      api.listFinanceAccounts(1, type, "", 100)
    ))).then((pages) => {
      if (active) setAccounts(pages.flatMap((page) => page.items).filter((account) => account.isActive));
    }).catch((requestError) => {
      if (active) setReferenceError(describeApiError(requestError));
    }).finally(() => {
      if (active) setLoadingAccounts(false);
    });
    return () => { active = false; };
  }, [api]);

  const cashAccounts = useMemo(() => accounts.filter((account) => account.accountType === "asset"), [accounts]);
  const counterAccounts = useMemo(() => accounts.filter((account) => (
    (direction === "outgoing" && ["expense", "liability"].includes(account.accountType))
    || (direction === "incoming" && ["asset", "revenue"].includes(account.accountType))
  ) && account.id !== cashAccountId), [accounts, cashAccountId, direction]);
  const selectedCounter = counterAccounts.find((account) => account.id === counterAccountId);
  const canUseBudget = direction === "outgoing" && selectedCounter?.accountType === "expense";

  useEffect(() => {
    let active = true;
    setBudgets([]);
    setBudgetId("");
    if (!canUseBudget || !paidOn || !counterAccountId) {
      setLoadingBudgets(false);
      return () => { active = false; };
    }
    setLoadingBudgets(true);
    api.listFinanceBudgets(1, counterAccountId, paidOn, paidOn, 100)
      .then((page) => { if (active) setBudgets(page.items); })
      .catch((requestError) => { if (active) setError(describeApiError(requestError)); })
      .finally(() => { if (active) setLoadingBudgets(false); });
    return () => { active = false; };
  }, [api, canUseBudget, counterAccountId, paidOn]);

  function invalidateKey() {
    idempotency.current = null;
    setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      direction,
      paidOn,
      currency: currency.toUpperCase(),
      amount,
      description,
      ...(reference.trim() ? { reference: reference.trim() } : {}),
      cashAccountId,
      counterAccountId,
      ...(budgetId ? { budgetId } : {}),
    };
    const signature = JSON.stringify(payload);
    if (!idempotency.current || idempotency.current.signature !== signature) {
      idempotency.current = { signature, key: globalThis.crypto.randomUUID() };
    }
    try {
      const payment = await api.createFinancePayment({ ...payload, idempotencyKey: idempotency.current.key });
      onSaved(payment);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <LibraryFormPanel
      id="finance-payment-create-form"
      title="Comptabiliser un paiement"
      description="Le serveur cree le paiement et son journal equilibre dans une transaction. Les montants sont envoyes comme chaines decimales; un paiement comptabilise ne se modifie pas."
    >
      {referenceError && <AlertMessage title="Comptes indisponibles" requestId={referenceError.requestId}>{referenceError.message}</AlertMessage>}
      {loadingAccounts && <p className="loading-note" role="status">Chargement des comptes actifs...</p>}
      <form className="field-stack" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <SelectField id="finance-payment-direction-create" label="Sens du paiement" value={direction}
            onChange={(event) => { setDirection(event.target.value); setCashAccountId(""); setCounterAccountId(""); setBudgetId(""); invalidateKey(); }} required>
            <option value="outgoing">Sortie</option>
            <option value="incoming">Entree</option>
          </SelectField>
          <TextField id="finance-payment-date-create" label="Date comptable" type="date" value={paidOn}
            onChange={(event) => { setPaidOn(event.target.value); invalidateKey(); }} required />
        </div>
        <div className="form-grid form-grid--two">
          <SelectField id="finance-payment-cash-account" label="Compte de tresorerie" value={cashAccountId}
            onChange={(event) => { setCashAccountId(event.target.value); if (event.target.value === counterAccountId) setCounterAccountId(""); invalidateKey(); }} required disabled={loadingAccounts}>
            <option value="">Choisir un compte actif</option>
            {cashAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} - {account.name}</option>)}
          </SelectField>
          <SelectField id="finance-payment-counter-account" label="Compte de contrepartie" value={counterAccountId}
            onChange={(event) => { setCounterAccountId(event.target.value); setBudgetId(""); invalidateKey(); }} required disabled={loadingAccounts}>
            <option value="">Choisir un compte compatible</option>
            {counterAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} - {account.name} ({account.accountType})</option>)}
          </SelectField>
        </div>
        {canUseBudget && (
          <SelectField id="finance-payment-budget" label="Budget de charge (facultatif)" value={budgetId}
            onChange={(event) => { setBudgetId(event.target.value); invalidateKey(); }} disabled={loadingBudgets}>
            <option value="">Sans imputation budgetaire</option>
            {budgets.map((budget) => <option key={budget.id} value={budget.id}>{budget.code} - {budget.name} ({budget.availableAmount} disponibles)</option>)}
          </SelectField>
        )}
        {canUseBudget && !loadingBudgets && budgets.length === 0 && (
          <p className="field-hint" role="status">Aucun budget correspondant a ce compte et a cette date.</p>
        )}
        <div className="form-grid form-grid--two">
          <TextField id="finance-payment-amount-create" label="Montant" type="text" inputMode="decimal"
            pattern="[0-9]{1,16}([.][0-9]{1,2})?" maxLength={19} value={amount}
            onChange={(event) => { setAmount(event.target.value); invalidateKey(); }} required />
          <TextField id="finance-payment-currency-create" label="Devise" maxLength={3} minLength={3}
            pattern="[A-Za-z]{3}" value={currency}
            onChange={(event) => { setCurrency(event.target.value); invalidateKey(); }} required />
        </div>
        <div className="form-grid form-grid--two">
          <TextField id="finance-payment-reference-create" label="Reference (facultative)" maxLength={120}
            value={reference} onChange={(event) => { setReference(event.target.value); invalidateKey(); }} />
          <TextField id="finance-payment-description-create" label="Libelle" minLength={1} maxLength={2000}
            value={description} onChange={(event) => { setDescription(event.target.value); invalidateKey(); }} required />
        </div>
        {error && <AlertMessage title="Paiement impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button id="finance-payment-submit" type="submit" disabled={busy || loadingAccounts || loadingBudgets
            || !cashAccountId || !counterAccountId || cashAccountId === counterAccountId
            || !/^\d{1,16}(\.\d{1,2})?$/.test(amount) || /^0+(\.0{1,2})?$/.test(amount)
            || !/^[A-Za-z]{3}$/.test(currency) || !description.trim()}>
            {busy ? "Comptabilisation..." : "Comptabiliser le paiement"}
          </Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
