"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

export function FinanceAccountForm({ api, onSaved, onCancel }) {
  const [code, setCode] = useState(""); const [name, setName] = useState(""); const [accountType, setAccountType] = useState("expense");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(null);
    try { const account = await api.createFinanceAccount({ code, name, accountType }); onSaved(account); }
    catch (requestError) { setError(describeApiError(requestError)); } finally { setBusy(false); }
  }
  return <LibraryFormPanel id="finance-account-form" title="Ajouter un compte comptable" description="Les comptes sont immuables après création. Les codes sont normalisés par l’API; une répétition identique est idempotente.">
    <form id="finance-account-create-form" className="field-stack" onSubmit={submit}>
      <div className="form-grid form-grid--two">
        <TextField id="finance-account-code-new" label="Code du compte" maxLength={40} value={code} onChange={(event) => setCode(event.target.value)} required />
        <TextField id="finance-account-name-new" label="Nom du compte" maxLength={180} value={name} onChange={(event) => setName(event.target.value)} required />
      </div>
      <SelectField id="finance-account-type-new" label="Type comptable" value={accountType} onChange={(event) => setAccountType(event.target.value)} required>
        <option value="asset">Actif</option><option value="liability">Passif</option><option value="equity">Capitaux propres</option><option value="revenue">Produit</option><option value="expense">Charge</option>
      </SelectField>
      {error && <AlertMessage title="Création du compte impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
      <div className="form-actions"><Button type="submit" disabled={busy || !code.trim() || !name.trim()}>{busy ? "Création…" : "Créer le compte"}</Button><Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button></div>
    </form>
  </LibraryFormPanel>;
}
