"use client";

import { useEffect, useMemo, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { StatusBadge } from "../ui/status-badge.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { FinanceBudgetForm } from "./FinanceBudgetForm.jsx";
import { FinancePaymentForm } from "./FinancePaymentForm.jsx";
import { FinancePaymentReversalForm } from "./FinancePaymentReversalForm.jsx";
import { FinanceJournalForm } from "./FinanceJournalForm.jsx";
import { FinanceAccountForm } from "./FinanceAccountForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function Reference({ value }) {
  return value ? <code>{value}</code> : "—";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { dateStyle: "medium" });
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function DateRangeFilter({ from, to, onFromChange, onToChange, idPrefix }) {
  return (
    <>
      <label className="field" htmlFor={`${idPrefix}-from`}>
        Du
        <input
          id={`${idPrefix}-from`}
          type="date"
          value={from}
          onChange={(event) => onFromChange(event.target.value)}
        />
      </label>
      <label className="field" htmlFor={`${idPrefix}-to`}>
        Au
        <input
          id={`${idPrefix}-to`}
          type="date"
          value={to}
          onChange={(event) => onToChange(event.target.value)}
        />
      </label>
    </>
  );
}

export function FinanceWorkspace() {
  const { api, user } = useAuth();
  const canReadAccounts = hasPermission(user, "finance:accounts:read");
  const canReadBudgets = hasPermission(user, "finance:budgets:read");
  const canReadJournals = hasPermission(user, "finance:journals:read");
  const canReadPayments = hasPermission(user, "finance:payments:read");
  const canCreateBudgets = hasPermission(user, "finance:budgets:create");
  const canCreateAccounts = hasPermission(user, "finance:accounts:create");
  const canCreateJournals = hasPermission(user, "finance:journals:create");
  const canCreatePayments = hasPermission(user, "finance:payments:create");
  const canReversePayments = hasPermission(user, "finance:payments:reverse");
  const canUsePayments = canReadPayments || canCreatePayments;
  const canAccessFinance = canReadAccounts || canReadBudgets || canReadJournals
    || canReadPayments || canCreatePayments || canReversePayments || canCreateJournals || canCreateAccounts;

  const [accountsPageNumber, setAccountsPageNumber] = useState(1);
  const [accountsRefresh, setAccountsRefresh] = useState(0);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accountType, setAccountType] = useState("");
  const [accountActive, setAccountActive] = useState("");
  const [accountsPage, setAccountsPage] = useState(null);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsError, setAccountsError] = useState(null);

  const [budgetsPageNumber, setBudgetsPageNumber] = useState(1);
  const [budgetAccountId, setBudgetAccountId] = useState("");
  const [budgetFrom, setBudgetFrom] = useState("");
  const [budgetTo, setBudgetTo] = useState("");
  const [budgetsPage, setBudgetsPage] = useState(null);
  const [budgetsLoading, setBudgetsLoading] = useState(false);
  const [budgetsError, setBudgetsError] = useState(null);
  const [budgetRefresh, setBudgetRefresh] = useState(0);
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [budgetAccounts, setBudgetAccounts] = useState(null);
  const [budgetAccountsError, setBudgetAccountsError] = useState(null);

  const [journalsPageNumber, setJournalsPageNumber] = useState(1);
  const [journalsRefresh, setJournalsRefresh] = useState(0);
  const [journalDetailRefresh, setJournalDetailRefresh] = useState(0);
  const [journalFrom, setJournalFrom] = useState("");
  const [journalTo, setJournalTo] = useState("");
  const [journalCurrency, setJournalCurrency] = useState("");
  const [journalsPage, setJournalsPage] = useState(null);
  const [journalsLoading, setJournalsLoading] = useState(false);
  const [journalsError, setJournalsError] = useState(null);
  const [selectedJournalId, setSelectedJournalId] = useState(null);
  const [journalDetail, setJournalDetail] = useState(null);
  const [journalDetailLoading, setJournalDetailLoading] = useState(false);
  const [journalDetailError, setJournalDetailError] = useState(null);
  const [showJournalForm, setShowJournalForm] = useState(false);
  const [journalAccounts, setJournalAccounts] = useState(null);
  const [journalAccountsError, setJournalAccountsError] = useState(null);

  const [paymentsPageNumber, setPaymentsPageNumber] = useState(1);
  const [paymentsRefresh, setPaymentsRefresh] = useState(0);
  const [paymentDetailRefresh, setPaymentDetailRefresh] = useState(0);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showReversalForm, setShowReversalForm] = useState(false);
  const [paymentDirection, setPaymentDirection] = useState("");
  const [paymentFrom, setPaymentFrom] = useState("");
  const [paymentTo, setPaymentTo] = useState("");
  const [paymentsPage, setPaymentsPage] = useState(null);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [paymentDetail, setPaymentDetail] = useState(null);
  const [paymentDetailLoading, setPaymentDetailLoading] = useState(false);
  const [paymentDetailError, setPaymentDetailError] = useState(null);

  useEffect(() => {
    if (!canReadAccounts) return undefined;
    let active = true;
    setAccountsLoading(true);
    setAccountsError(null);
    setAccountsPage(null);
    api.listFinanceAccounts(accountsPageNumber, accountType, accountActive)
      .then((result) => { if (active) setAccountsPage(result); })
      .catch((error) => { if (active) setAccountsError(describeApiError(error)); })
      .finally(() => { if (active) setAccountsLoading(false); });
    return () => { active = false; };
  }, [api, accountActive, accountType, accountsPageNumber, accountsRefresh, canReadAccounts]);

  useEffect(() => {
    if (!canReadBudgets) return undefined;
    let active = true;
    setBudgetsLoading(true);
    setBudgetsError(null);
    setBudgetsPage(null);
    api.listFinanceBudgets(budgetsPageNumber, budgetAccountId.trim(), budgetFrom, budgetTo)
      .then((result) => { if (active) setBudgetsPage(result); })
      .catch((error) => { if (active) setBudgetsError(describeApiError(error)); })
      .finally(() => { if (active) setBudgetsLoading(false); });
    return () => { active = false; };
  }, [api, budgetAccountId, budgetFrom, budgetTo, budgetsPageNumber, canReadBudgets, budgetRefresh]);

  useEffect(() => {
    if (!canCreateBudgets || !showBudgetForm) return undefined;
    let active = true;
    setBudgetAccountsError(null);
    api.listFinanceAccounts(1, "expense")
      .then((result) => { if (active) setBudgetAccounts(result.items); })
      .catch((error) => { if (active) setBudgetAccountsError(describeApiError(error)); });
    return () => { active = false; };
  }, [api, canCreateBudgets, showBudgetForm]);

  useEffect(() => {
    if (!canReadJournals) return undefined;
    let active = true;
    setJournalsLoading(true);
    setJournalsError(null);
    setJournalsPage(null);
    api.listFinanceJournals(journalsPageNumber, journalFrom, journalTo, journalCurrency.trim())
      .then((result) => { if (active) setJournalsPage(result); })
      .catch((error) => { if (active) setJournalsError(describeApiError(error)); })
      .finally(() => { if (active) setJournalsLoading(false); });
    return () => { active = false; };
  }, [api, canReadJournals, journalCurrency, journalFrom, journalTo, journalsPageNumber, journalsRefresh]);

  useEffect(() => {
    if (!canReadPayments) return undefined;
    let active = true;
    setPaymentsLoading(true);
    setPaymentsError(null);
    setPaymentsPage(null);
    api.listFinancePayments(paymentsPageNumber, paymentDirection, paymentFrom, paymentTo)
      .then((result) => { if (active) setPaymentsPage(result); })
      .catch((error) => { if (active) setPaymentsError(describeApiError(error)); })
      .finally(() => { if (active) setPaymentsLoading(false); });
    return () => { active = false; };
  }, [api, canReadPayments, paymentDirection, paymentFrom, paymentTo, paymentsPageNumber, paymentsRefresh]);

  useEffect(() => {
    if (!canReadJournals || !selectedJournalId) return undefined;
    let active = true;
    setJournalDetailLoading(true);
    setJournalDetailError(null);
    setJournalDetail(null);
    api.getFinanceJournal(selectedJournalId)
      .then((result) => { if (active) setJournalDetail(result); })
      .catch((error) => { if (active) setJournalDetailError(describeApiError(error)); })
      .finally(() => { if (active) setJournalDetailLoading(false); });
    return () => { active = false; };
  }, [api, canReadJournals, journalDetailRefresh, selectedJournalId]);

  useEffect(() => {
    if (!canCreateJournals || !showJournalForm) return undefined;
    let active = true;
    setJournalAccountsError(null);
    api.listFinanceAccounts(1, "", "true", 100)
      .then((result) => { if (active) setJournalAccounts(result.items); })
      .catch((error) => { if (active) setJournalAccountsError(describeApiError(error)); });
    return () => { active = false; };
  }, [api, canCreateJournals, showJournalForm]);

  useEffect(() => {
    if (!canReadPayments || !selectedPaymentId) return undefined;
    let active = true;
    setPaymentDetailLoading(true);
    setPaymentDetailError(null);
    setPaymentDetail(null);
    api.getFinancePayment(selectedPaymentId)
      .then((result) => { if (active) setPaymentDetail(result); })
      .catch((error) => { if (active) setPaymentDetailError(describeApiError(error)); })
      .finally(() => { if (active) setPaymentDetailLoading(false); });
    return () => { active = false; };
  }, [api, canReadPayments, paymentDetailRefresh, selectedPaymentId]);

  const accountNames = useMemo(() => new Map(
    (accountsPage?.items || []).map((account) => [account.id, `${account.code} · ${account.name}`]),
  ), [accountsPage]);

  const accountColumns = [
    { key: "code", label: "Code" },
    { key: "name", label: "Compte" },
    { key: "accountType", label: "Type" },
    {
      key: "isActive",
      label: "Statut",
      render: (account) => account.isActive ? "Actif" : "Inactif",
    },
  ];

  const budgetColumns = [
    { key: "code", label: "Code" },
    { key: "name", label: "Budget" },
    {
      key: "accountId",
      label: "Compte",
      render: (budget) => accountNames.get(budget.accountId) || <Reference value={budget.accountId} />,
    },
    { key: "periodStart", label: "Début", render: (budget) => formatDate(budget.periodStart) },
    { key: "periodEnd", label: "Fin", render: (budget) => formatDate(budget.periodEnd) },
    { key: "amount", label: "Plafond" },
    { key: "actualAmount", label: "Réalisé" },
    { key: "availableAmount", label: "Disponible" },
  ];

  const journalColumns = [
    { key: "transactionDate", label: "Date", render: (journal) => formatDate(journal.transactionDate) },
    { key: "description", label: "Libellé" },
    { key: "currency", label: "Devise" },
    { key: "status", label: "Statut", render: () => <StatusBadge variant="success">Comptabilisé</StatusBadge> },
    { key: "lineCount", label: "Lignes", render: (journal) => journal.lines.length },
    {
      key: "detail",
      label: "Détail",
      render: (journal) => (
        <Button
          variant="quiet"
          aria-label={`Consulter le journal ${journal.id}`}
          onClick={() => setSelectedJournalId(journal.id)}
        >
          Consulter
        </Button>
      ),
    },
  ];

  const journalLineColumns = [
    { key: "lineNumber", label: "N°" },
    { key: "accountCode", label: "Compte" },
    { key: "accountName", label: "Intitulé" },
    { key: "debit", label: "Débit" },
    { key: "credit", label: "Crédit" },
    { key: "description", label: "Libellé" },
  ];

  const paymentColumns = [
    { key: "paidOn", label: "Date", render: (payment) => formatDate(payment.paidOn) },
    { key: "direction", label: "Sens", render: (payment) => payment.direction === "incoming" ? "Entrée" : "Sortie" },
    { key: "description", label: "Libellé" },
    { key: "reference", label: "Référence", render: (payment) => payment.reference || "—" },
    { key: "amount", label: "Montant" },
    { key: "currency", label: "Devise" },
    {
      key: "status",
      label: "Statut",
      render: (payment) => (
        <StatusBadge variant={payment.status === "reversed" ? "danger" : "success"}>
          {payment.status === "reversed" ? "Contrepassé" : "Comptabilisé"}
        </StatusBadge>
      ),
    },
    {
      key: "detail",
      label: "Détail",
      render: (payment) => (
        <Button
          variant="quiet"
          aria-label={`Consulter le paiement ${payment.id}`}
          onClick={() => setSelectedPaymentId(payment.id)}
        >
          Consulter
        </Button>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <header id="finance" className="page-heading" aria-labelledby="finance-heading">
        <p className="eyebrow">Finance · consultation et budgets autorisés</p>
        <h2 id="finance-heading">Vue financière</h2>
        <p className="page-lede">
          Consultez le plan comptable, les budgets, les journaux et les paiements.
          Les montants sont affichés tels que fournis par l’API. Les budgets créés
          sont immuables; les écritures et paiements sont postés par l’API et ne sont pas modifiables dans le Web.
        </p>
      </header>

      {!canAccessFinance && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder une permission Finance de lecture pour accéder à ces données.
        </AlertMessage>
      )}

      {canReadAccounts && (
        <section className="section-stack" aria-labelledby="finance-accounts-title">
          <div className="section-heading">
            <div><p className="eyebrow">01 · Référentiel</p><h3 id="finance-accounts-title">Plan comptable</h3></div>
            <span>{accountsPage?.totalItems ?? "—"} compte(s)</span>
            {canCreateAccounts && <Button onClick={() => setShowAccountForm(true)}>Ajouter un compte</Button>}
          </div>
          {showAccountForm && canCreateAccounts && <FinanceAccountForm api={api} onCancel={() => setShowAccountForm(false)} onSaved={() => { setShowAccountForm(false); setAccountsPageNumber(1); setAccountsRefresh((value) => value + 1); }} />}
          <div className="stock-filter-row">
            <label className="field" htmlFor="finance-account-type">
              Type
              <select id="finance-account-type" value={accountType} onChange={(event) => {
                setAccountType(event.target.value);
                setAccountsPageNumber(1);
              }}>
                <option value="">Tous</option>
                <option value="asset">Actif</option>
                <option value="liability">Passif</option>
                <option value="equity">Capitaux propres</option>
                <option value="revenue">Produit</option>
                <option value="expense">Charge</option>
              </select>
            </label>
            <label className="field" htmlFor="finance-account-active">
              État
              <select id="finance-account-active" value={accountActive} onChange={(event) => {
                setAccountActive(event.target.value);
                setAccountsPageNumber(1);
              }}>
                <option value="">Tous</option>
                <option value="true">Actifs</option>
                <option value="false">Inactifs</option>
              </select>
            </label>
          </div>
          {accountsError && <AlertMessage title="Plan comptable indisponible" requestId={accountsError.requestId}>{accountsError.message}</AlertMessage>}
          {accountsLoading && <p className="loading-note" role="status">Chargement des comptes…</p>}
          {!accountsLoading && accountsPage && (
            <>
              <DataTable caption="Plan comptable Finance" columns={accountColumns} rows={accountsPage.items} rowKey={(account) => account.id} emptyTitle="Aucun compte" emptyDescription="Aucun compte ne correspond aux filtres." />
              <PaginationControls page={accountsPage.page} totalPages={accountsPage.totalPages} onChange={setAccountsPageNumber} disabled={accountsLoading} />
            </>
          )}
        </section>
      )}

      {!canReadAccounts && canCreateAccounts && <section className="section-stack" aria-labelledby="finance-accounts-create-title">
        <h3 id="finance-accounts-create-title">Plan comptable</h3>
        <Button onClick={() => setShowAccountForm((value) => !value)}>{showAccountForm ? "Fermer" : "Ajouter un compte"}</Button>
        {showAccountForm && <FinanceAccountForm api={api} onCancel={() => setShowAccountForm(false)} onSaved={() => setShowAccountForm(false)} />}
      </section>}

      {canReadBudgets && (
        <section className="section-stack" aria-labelledby="finance-budgets-title">
          <div className="section-heading">
            <div><p className="eyebrow">02 · Budgets</p><h3 id="finance-budgets-title">Budgets et consommation</h3></div>
            <span>{budgetsPage?.totalItems ?? "—"} budget(s)</span>
            {canCreateBudgets && <Button onClick={() => setShowBudgetForm(true)}>Créer un budget</Button>}
          </div>
          {showBudgetForm && canCreateBudgets && <div className="section-stack">
            {budgetAccountsError && <AlertMessage title="Comptes de charge indisponibles" requestId={budgetAccountsError.requestId}>{budgetAccountsError.message}</AlertMessage>}
            {!budgetAccounts && !budgetAccountsError && <p className="loading-note" role="status">Chargement des comptes de charge…</p>}
            {budgetAccounts && <FinanceBudgetForm api={api} accounts={budgetAccounts}
              onCancel={() => setShowBudgetForm(false)} onSaved={() => {
                setShowBudgetForm(false);
                setBudgetsPageNumber(1);
                setBudgetRefresh((value) => value + 1);
              }} />}
          </div>}
          <div className="stock-filter-row">
            <label className="field" htmlFor="finance-budget-account">
              Compte (UUID)
              <input id="finance-budget-account" value={budgetAccountId} maxLength={36} onChange={(event) => {
                setBudgetAccountId(event.target.value);
                setBudgetsPageNumber(1);
              }} />
            </label>
            <DateRangeFilter
              idPrefix="finance-budget"
              from={budgetFrom}
              to={budgetTo}
              onFromChange={(value) => { setBudgetFrom(value); setBudgetsPageNumber(1); }}
              onToChange={(value) => { setBudgetTo(value); setBudgetsPageNumber(1); }}
            />
          </div>
          {budgetsError && <AlertMessage title="Budgets indisponibles" requestId={budgetsError.requestId}>{budgetsError.message}</AlertMessage>}
          {budgetsLoading && <p className="loading-note" role="status">Chargement des budgets…</p>}
          {!budgetsLoading && budgetsPage && (
            <>
              <DataTable caption="Budgets Finance" columns={budgetColumns} rows={budgetsPage.items} rowKey={(budget) => budget.id} emptyTitle="Aucun budget" emptyDescription="Aucun budget ne correspond aux filtres." />
              <PaginationControls page={budgetsPage.page} totalPages={budgetsPage.totalPages} onChange={setBudgetsPageNumber} disabled={budgetsLoading} />
            </>
          )}
        </section>
      )}

      {(canReadJournals || canCreateJournals) && (
        <section className="section-stack" aria-labelledby="finance-journals-title">
          <div className="section-heading">
            <div><p className="eyebrow">03 · Comptabilité</p><h3 id="finance-journals-title">Journaux comptabilisés</h3></div>
            <span>{journalsPage?.totalItems ?? "—"} écriture(s)</span>
            {canCreateJournals && <Button onClick={() => setShowJournalForm(true)}>Comptabiliser une écriture</Button>}
          </div>
          {showJournalForm && canCreateJournals && (
            journalAccountsError
              ? <AlertMessage title="Comptes indisponibles" requestId={journalAccountsError.requestId}>{journalAccountsError.message}</AlertMessage>
              : journalAccounts
                ? <FinanceJournalForm api={api} accounts={journalAccounts}
                  onCancel={() => setShowJournalForm(false)}
                  onSaved={(entry) => {
                    setShowJournalForm(false);
                    setSelectedJournalId(entry.id);
                    setJournalsPageNumber(1);
                    setJournalsRefresh((value) => value + 1);
                    setJournalDetailRefresh((value) => value + 1);
                    setJournalDetail(null);
                    setJournalDetailError(null);
                  }} />
                : <p className="loading-note" role="status">Chargement des comptes actifs…</p>
          )}
          {canReadJournals && <div className="stock-filter-row">
            <DateRangeFilter
              idPrefix="finance-journal"
              from={journalFrom}
              to={journalTo}
              onFromChange={(value) => { setJournalFrom(value); setJournalsPageNumber(1); }}
              onToChange={(value) => { setJournalTo(value); setJournalsPageNumber(1); }}
            />
            <label className="field" htmlFor="finance-journal-currency">
              Devise
              <input id="finance-journal-currency" value={journalCurrency} maxLength={3} onChange={(event) => {
                setJournalCurrency(event.target.value);
                setJournalsPageNumber(1);
              }} />
            </label>
          </div>}
          {journalsError && <AlertMessage title="Journaux indisponibles" requestId={journalsError.requestId}>{journalsError.message}</AlertMessage>}
          {journalsLoading && <p className="loading-note" role="status">Chargement des journaux…</p>}
          {!journalsLoading && journalsPage && (
            <>
              <DataTable caption="Journaux comptabilisés" columns={journalColumns} rows={journalsPage.items} rowKey={(journal) => journal.id} emptyTitle="Aucun journal" emptyDescription="Aucune écriture ne correspond aux filtres." />
              <PaginationControls page={journalsPage.page} totalPages={journalsPage.totalPages} onChange={setJournalsPageNumber} disabled={journalsLoading} />
            </>
          )}
        </section>
      )}

      {selectedJournalId && canReadJournals && (
        <SurfaceCard title="Détail de l’écriture comptable">
          {journalDetailLoading && <p className="loading-note" role="status">Chargement de l’écriture…</p>}
          {journalDetailError && <AlertMessage title="Écriture indisponible" requestId={journalDetailError.requestId}>{journalDetailError.message}</AlertMessage>}
          {journalDetail && (
            <div className="section-stack">
              <p><strong>Date</strong> · {formatDate(journalDetail.transactionDate)} &nbsp; <strong>Devise</strong> · {journalDetail.currency} &nbsp; <StatusBadge variant="success">Comptabilisé</StatusBadge></p>
              <p><strong>Libellé</strong> · {journalDetail.description}</p>
              <DataTable caption="Lignes du journal" columns={journalLineColumns} rows={journalDetail.lines} rowKey={(line) => line.id} emptyTitle="Aucune ligne" emptyDescription="Aucune ligne n’a été retournée." />
            </div>
          )}
        </SurfaceCard>
      )}

      {canReadPayments && (
        <section className="section-stack" aria-labelledby="finance-payments-title">
          <div className="section-heading">
            <div><p className="eyebrow">04 · Trésorerie</p><h3 id="finance-payments-title">Paiements comptabilisés</h3></div>
            <span>{paymentsPage?.totalItems ?? "—"} paiement(s)</span>
            {canCreatePayments && canReadAccounts && <Button onClick={() => setShowPaymentForm(true)}>Comptabiliser un paiement</Button>}
          </div>

          {showPaymentForm && canCreatePayments && canReadAccounts && <FinancePaymentForm api={api}
            onCancel={() => setShowPaymentForm(false)} onSaved={(payment) => {
              setShowPaymentForm(false);
              setSelectedPaymentId(payment.id);
              setPaymentsPageNumber(1);
              setPaymentsRefresh((value) => value + 1);
              setPaymentDetailRefresh((value) => value + 1);
            }} />}
          <div className="stock-filter-row">
            <label className="field" htmlFor="finance-payment-direction">
              Sens
              <select id="finance-payment-direction" value={paymentDirection} onChange={(event) => {
                setPaymentDirection(event.target.value);
                setPaymentsPageNumber(1);
              }}>
                <option value="">Tous</option>
                <option value="incoming">Entrées</option>
                <option value="outgoing">Sorties</option>
              </select>
            </label>
            <DateRangeFilter
              idPrefix="finance-payment"
              from={paymentFrom}
              to={paymentTo}
              onFromChange={(value) => { setPaymentFrom(value); setPaymentsPageNumber(1); }}
              onToChange={(value) => { setPaymentTo(value); setPaymentsPageNumber(1); }}
            />
          </div>
          {paymentsError && <AlertMessage title="Paiements indisponibles" requestId={paymentsError.requestId}>{paymentsError.message}</AlertMessage>}
          {paymentsLoading && <p className="loading-note" role="status">Chargement des paiements…</p>}
          {!paymentsLoading && paymentsPage && (
            <>
              <DataTable caption="Paiements comptabilisés" columns={paymentColumns} rows={paymentsPage.items} rowKey={(payment) => payment.id} emptyTitle="Aucun paiement" emptyDescription="Aucun paiement ne correspond aux filtres." />
              <PaginationControls page={paymentsPage.page} totalPages={paymentsPage.totalPages} onChange={setPaymentsPageNumber} disabled={paymentsLoading} />
            </>
          )}
        </section>
      )}

      {selectedPaymentId && canReadPayments && (
        <SurfaceCard title="Détail du paiement">
          {paymentDetailLoading && <p className="loading-note" role="status">Chargement du paiement…</p>}
          {paymentDetailError && <AlertMessage title="Paiement indisponible" requestId={paymentDetailError.requestId}>{paymentDetailError.message}</AlertMessage>}
          {paymentDetail && (
            <div className="section-stack">
              <div className="form-grid form-grid--two">
                <p><strong>Date</strong><br />{formatDate(paymentDetail.paidOn)}</p>
                <p><strong>Sens</strong><br />{paymentDetail.direction === "incoming" ? "Entrée" : "Sortie"}</p>
                <p><strong>Montant</strong><br />{paymentDetail.amount} {paymentDetail.currency}</p>
                <p><strong>Statut</strong><br />{paymentDetail.status === "reversed" ? "Contrepassé" : "Comptabilisé"}</p>
                <p><strong>Référence</strong><br />{paymentDetail.reference || "—"}</p>
                <p><strong>Journal lié</strong><br /><Reference value={paymentDetail.journalEntryId} /></p>
                <p><strong>Compte de trésorerie</strong><br /><Reference value={paymentDetail.cashAccountId} /></p>
                <p><strong>Compte de contrepartie</strong><br /><Reference value={paymentDetail.counterAccountId} /></p>
                {paymentDetail.reversalReason && <p><strong>Motif de contre-écriture</strong><br />{paymentDetail.reversalReason} · {formatDate(paymentDetail.reversalDate)}</p>}
                <p><strong>Créé le</strong><br />{formatDateTime(paymentDetail.createdAt)}</p>
              </div>
              <h4>Écriture associée</h4>
              <DataTable caption="Lignes de l’écriture du paiement" columns={journalLineColumns} rows={paymentDetail.journalEntry?.lines || []} rowKey={(line) => line.id} emptyTitle="Aucune ligne" emptyDescription="Aucune ligne de journal n’a été retournée." />
              {paymentDetail.reversalEntry && (
                <>
                  <h4>Contre-écriture</h4>
                  <DataTable caption="Lignes de la contre-écriture" columns={journalLineColumns} rows={paymentDetail.reversalEntry.lines} rowKey={(line) => line.id} emptyTitle="Aucune ligne" emptyDescription="Aucune ligne de contre-écriture n’a été retournée." />
                </>
              )}
              {canReversePayments && paymentDetail.status !== "reversed" && (
                <Button onClick={() => setShowReversalForm(true)}>Annuler par contre-ecriture</Button>
              )}
              {showReversalForm && canReversePayments && paymentDetail.status !== "reversed" && (
                <FinancePaymentReversalForm api={api} payment={paymentDetail}
                  onCancel={() => setShowReversalForm(false)} onSaved={() => {
                    setShowReversalForm(false);
                    setPaymentsRefresh((value) => value + 1);
                    setPaymentDetailRefresh((value) => value + 1);
                  }} />
              )}
            </div>
          )}
        </SurfaceCard>
      )}
    </div>
  );
}
