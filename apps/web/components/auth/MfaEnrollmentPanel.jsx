"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider.jsx";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { TextField } from "../ui/form-fields.jsx";

export function MfaEnrollmentPanel() {
  const {
    api,
    finishMfaEnrollment,
    startMfaEnrollment,
  } = useAuth();
  const [password, setPassword] = useState("");
  const [enrollment, setEnrollment] = useState(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [savedCodes, setSavedCodes] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleStart(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await startMfaEnrollment(password);
      setEnrollment(result);
      setPassword("");
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleEnable(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await api.enableMfa(code.trim());
      setRecoveryCodes(result.recoveryCodes);
      setCode("");
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  function restartEnrollment() {
    setEnrollment(null);
    setCode("");
    setError(null);
  }

  return (
    <div className="auth-layout">
      <header className="page-heading">
        <p className="eyebrow">Étape obligatoire</p>
        <h1>Protégez votre compte avec le MFA</h1>
        <p className="page-lede">
          La politique de votre organisation exige un facteur MFA avant l’accès
          aux fonctions métier.
        </p>
      </header>

      <SurfaceCard
        title={recoveryCodes.length ? "Codes de secours" : "Configuration MFA"}
        headingLevel={2}
      >
        {error && (
          <AlertMessage title="Configuration MFA impossible" requestId={error.requestId}>
            {error.message}
          </AlertMessage>
        )}

        {!enrollment && recoveryCodes.length === 0 && (
          <form className="field-stack" onSubmit={handleStart}>
            <p className="card-description">
              Confirmez votre mot de passe pour générer une clé temporaire.
              Elle sera affichée une seule fois.
            </p>
            <TextField
              id="mfa-password"
              label="Mot de passe courant"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <Button type="submit" disabled={busy}>
              {busy ? "Préparation…" : "Préparer l’enrôlement"}
            </Button>
          </form>
        )}

        {enrollment && recoveryCodes.length === 0 && (
          <div className="field-stack">
            <AlertMessage variant="warning" title="Clé secrète temporaire">
              Ne partagez pas cette clé. Ajoutez-la dans votre application
              d’authentification avant son expiration.
            </AlertMessage>
            <details className="secret-details">
              <summary>Afficher la clé de configuration</summary>
              <p>Clé manuelle</p>
              <code className="secret-value">{enrollment.secret}</code>
              <p>URI de provisionnement</p>
              <code className="secret-value">{enrollment.provisioningUri}</code>
            </details>
            <p className="field-hint">
              Expiration : {new Date(enrollment.enrollmentExpiresAt).toLocaleString("fr-FR")}
            </p>
            <form className="field-stack" onSubmit={handleEnable}>
              <TextField
                id="mfa-confirmation-code"
                label="Code généré par votre application"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
                maxLength={6}
              />
              <div className="button-row">
                <Button type="submit" disabled={busy}>
                  {busy ? "Vérification…" : "Activer le MFA"}
                </Button>
                <Button type="button" variant="secondary" onClick={restartEnrollment}>
                  Recommencer
                </Button>
              </div>
            </form>
          </div>
        )}

        {recoveryCodes.length > 0 && (
          <div className="field-stack">
            <AlertMessage variant="warning" title="À conserver hors de l’application">
              Chaque code ne peut être utilisé qu’une fois. Ils ne seront plus
              affichés après avoir quitté cet écran.
            </AlertMessage>
            <ul className="recovery-code-list">
              {recoveryCodes.map((recoveryCode) => (
                <li key={recoveryCode}><code>{recoveryCode}</code></li>
              ))}
            </ul>
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={savedCodes}
                onChange={(event) => setSavedCodes(event.target.checked)}
              />
              J’ai enregistré mes codes de secours dans un endroit sûr.
            </label>
            <Button
              type="button"
              disabled={!savedCodes}
              onClick={() => {
                setRecoveryCodes([]);
                setSavedCodes(false);
                setEnrollment(null);
                finishMfaEnrollment();
              }}
            >
              Continuer vers l’espace métier
            </Button>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
