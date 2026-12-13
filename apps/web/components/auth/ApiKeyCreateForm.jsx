"use client";

import { useState } from "react";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";

export function ApiKeyCreateForm({ scopes, onSubmit, busy, secret, onDismiss }) {
  const [name, setName] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("30");
  const [selectedScopes, setSelectedScopes] = useState([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    try {
      await onSubmit({ name, expiresInDays: Number(expiresInDays), permissions: selectedScopes, currentPassword, mfaCode });
      setCurrentPassword("");
      setMfaCode("");
    } catch (requestError) {
      setError(requestError);
    }
  }

  function toggleScope(scope, checked) {
    setSelectedScopes((current) => checked
      ? [...current, scope]
      : current.filter((item) => item !== scope));
  }

  return (
    <LibraryFormPanel id="api-key-create-panel" title="Créer une clé API"
      description="Choisissez uniquement les permissions nécessaires. La création exige votre mot de passe et un code MFA; le secret complet ne sera affiché qu’une seule fois.">
      {error && <AlertMessage title="Création impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
      {secret ? (
        <div className="section-stack" role="status" aria-live="polite">
          <p><strong>Copiez ce secret maintenant.</strong> Il ne sera plus consultable après fermeture de ce message.</p>
          <code className="api-key-secret" data-testid="api-key-secret">{secret}</code>
          <Button type="button" onClick={onDismiss}>J’ai copié le secret</Button>
        </div>
      ) : (
        <form id="api-key-create-form" className="form-stack" onSubmit={submit}>
          <TextField id="api-key-name" label="Nom de la clé" minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} required />
          <SelectField id="api-key-expiry" label="Durée de validité" value={expiresInDays} onChange={(event) => setExpiresInDays(event.target.value)}>
            <option value="7">7 jours</option><option value="30">30 jours</option><option value="90">90 jours</option>
          </SelectField>
          <fieldset className="field-stack">
            <legend className="field-label">Scopes autorisés ({selectedScopes.length}/20)</legend>
            {scopes.map((scope) => <label className="checkbox-field" key={scope}>
              <input type="checkbox" checked={selectedScopes.includes(scope)} disabled={!selectedScopes.includes(scope) && selectedScopes.length >= 20} onChange={(event) => toggleScope(scope, event.target.checked)} />{scope}
            </label>)}
          </fieldset>
          <TextField id="api-key-current-password" label="Mot de passe actuel" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          <TextField id="api-key-mfa-code" label="Code MFA ou code de récupération" inputMode="text" autoComplete="one-time-code" maxLength={23} value={mfaCode} onChange={(event) => setMfaCode(event.target.value)} required />
          <Button type="submit" disabled={busy || !selectedScopes.length}>{busy ? "Création…" : "Créer et afficher le secret"}</Button>
        </form>
      )}
    </LibraryFormPanel>
  );
}
