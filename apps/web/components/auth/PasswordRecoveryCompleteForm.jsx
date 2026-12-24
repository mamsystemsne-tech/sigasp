"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { TextField } from "../ui/form-fields.jsx";

export function PasswordRecoveryCompleteForm({ api, initialTenantCode = "", initialEmail = "", onBack }) {
  const [tenantCode, setTenantCode] = useState(initialTenantCode);
  const [email, setEmail] = useState(initialEmail);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [completed, setCompleted] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.completePasswordRecovery({
        tenantCode: tenantCode.trim(),
        email: email.trim(),
        recoveryToken: recoveryToken.trim(),
        password,
      });
      setRecoveryToken("");
      setPassword("");
      setConfirmPassword("");
      setCompleted(true);
    } catch (failure) {
      setError(describeApiError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <LibraryFormPanel
      id="password-recovery-complete-panel"
      title="Récupérer l’accès au compte"
      description="Saisissez le jeton reçu hors bande. Le jeton expire après 15 minutes et ne peut être utilisé qu’une fois."
    >
      {completed ? (
        <div className="field-stack">
          <p role="status">Le mot de passe a été changé et les sessions existantes ont été révoquées. Connectez-vous avec le nouveau mot de passe. Si MFA est activé, son code reste requis.</p>
          <Button type="button" onClick={onBack}>Retour à la connexion</Button>
        </div>
      ) : (
        <form className="field-stack" onSubmit={submit}>
          <TextField id="recovery-tenant-code" label="Code organisation" autoComplete="organization" maxLength={80} value={tenantCode} onChange={(event) => setTenantCode(event.target.value)} required />
          <TextField id="recovery-email" label="Adresse e-mail du compte" type="email" autoComplete="username" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required />
          <TextField id="recovery-token" label="Jeton de récupération" autoComplete="off" spellCheck={false} pattern="[A-Za-z0-9_-]{43}" maxLength={43} value={recoveryToken} onChange={(event) => setRecoveryToken(event.target.value)} required />
          <TextField id="recovery-new-password" label="Nouveau mot de passe" type="password" autoComplete="new-password" minLength={12} maxLength={1024} value={password} onChange={(event) => setPassword(event.target.value)} required />
          <TextField id="recovery-confirm-password" label="Confirmer le nouveau mot de passe" type="password" autoComplete="new-password" minLength={12} maxLength={1024} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required error={confirmPassword && password !== confirmPassword ? "Les mots de passe ne correspondent pas." : undefined} />
          <AlertMessage variant="warning" title="Le MFA reste actif">
            Cette récupération ne réinitialise pas le facteur MFA. Utilisez votre code MFA ou un code de secours après le changement.
          </AlertMessage>
          {error && <AlertMessage title="Récupération refusée" requestId={error.requestId}>{error.message}</AlertMessage>}
          <div className="form-actions">
            <Button type="submit" disabled={busy || password.length < 12 || password !== confirmPassword || recoveryToken.length !== 43}>
              {busy ? "Mise à jour…" : "Changer le mot de passe"}
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={onBack}>Retour à la connexion</Button>
          </div>
        </form>
      )}
    </LibraryFormPanel>
  );
}
