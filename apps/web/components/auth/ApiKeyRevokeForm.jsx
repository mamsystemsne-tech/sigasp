"use client";

import { useState } from "react";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { TextField } from "../ui/form-fields.jsx";

export function ApiKeyRevokeForm({ apiKey, onSubmit, onCancel, busy }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (!confirmed) return;
    setError(null);
    try {
      await onSubmit(apiKey.id, { currentPassword, mfaCode });
    } catch (requestError) {
      setError(requestError);
    }
  }

  return (
    <LibraryFormPanel id="api-key-revoke-panel" title={`Révoquer ${apiKey.name}`}
      description="La révocation est immédiate et coupe les appels utilisant cette clé. Elle ne peut pas être annulée.">
      {error && <AlertMessage title="Révocation impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
      <form id="api-key-revoke-form" className="form-stack" onSubmit={submit}>
        <TextField id="api-key-revoke-password" label="Mot de passe actuel" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
        <TextField id="api-key-revoke-mfa-code" label="Code MFA ou code de récupération" autoComplete="one-time-code" maxLength={23} value={mfaCode} onChange={(event) => setMfaCode(event.target.value)} required />
        <label className="checkbox-field"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />Je confirme la révocation immédiate de cette clé.</label>
        <div className="form-actions">
          <Button type="submit" disabled={busy || !confirmed}>{busy ? "Révocation…" : "Confirmer la révocation"}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
