"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { TextField } from "../ui/form-fields.jsx";

export function PasswordRecoveryIssueForm({ api, targetUser, onCancel }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [identityVerified, setIdentityVerified] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const issued = await api.issuePasswordRecovery(targetUser.email, currentPassword);
      setCurrentPassword("");
      setResult(issued);
    } catch (failure) {
      setError(describeApiError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <LibraryFormPanel
      id="password-recovery-issue-panel"
      title="Émettre un jeton de récupération"
      description={`Compte cible : ${targetUser.display_name} (${targetUser.email}). Le serveur vérifiera votre permission et votre mot de passe.`}
    >
      {result ? (
        <div className="field-stack">
          <AlertMessage variant="warning" title="Jeton visible une seule fois">
            Vérifiez l’identité hors bande, puis remettez ce jeton par le canal approuvé. Il expire dans 15 minutes. Il ne remplace pas le facteur MFA.
          </AlertMessage>
          <output className="api-key-secret" aria-label="Jeton de récupération à remettre hors bande">
            {result.recoveryToken}
          </output>
          <p className="field-hint">Expiration : {new Date(result.expiresAt).toLocaleString("fr-FR")}</p>
          <div className="form-actions">
            <Button type="button" onClick={onCancel}>Fermer et effacer le jeton</Button>
          </div>
        </div>
      ) : (
        <form className="field-stack" onSubmit={submit}>
          <TextField
            id="password-recovery-issue-password"
            label="Votre mot de passe actuel"
            type="password"
            autoComplete="current-password"
            minLength={12}
            maxLength={1024}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />
          <label className="field field--checkbox">
            <input
              type="checkbox"
              checked={identityVerified}
              onChange={(event) => setIdentityVerified(event.target.checked)}
              required
            />
            <span className="field__label">J’ai vérifié l’identité de la personne hors bande.</span>
          </label>
          <AlertMessage variant="warning" title="Remise hors bande obligatoire">
            La plateforme n’envoie pas ce jeton par courriel. La remise doit suivre le canal approuvé par votre organisation.
          </AlertMessage>
          {error && <AlertMessage title="Émission refusée" requestId={error.requestId}>{error.message}</AlertMessage>}
          <div className="form-actions">
            <Button type="submit" disabled={busy || currentPassword.length < 12 || !identityVerified}>
              {busy ? "Vérification…" : "Émettre le jeton"}
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button>
          </div>
        </form>
      )}
    </LibraryFormPanel>
  );
}
