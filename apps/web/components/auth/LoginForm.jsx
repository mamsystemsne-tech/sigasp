"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider.jsx";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { TextField } from "../ui/form-fields.jsx";
import { PasswordRecoveryCompleteForm } from "./PasswordRecoveryCompleteForm.jsx";

export function LoginForm() {
  const { api, signIn, sessionNotice } = useAuth();
  const [tenantCode, setTenantCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [requiresMfaCode, setRequiresMfaCode] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [recoveringPassword, setRecoveringPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await signIn({
        tenantCode: tenantCode.trim(),
        email: email.trim(),
        password,
        ...(mfaCode.trim() ? { mfaCode: mfaCode.trim() } : {}),
      });
    } catch (requestError) {
      const describedError = describeApiError(requestError);
      if (requestError?.code === "MFA_REQUIRED") setRequiresMfaCode(true);
      setError(describedError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <header className="page-heading">
        <p className="eyebrow">Espace sécurisé</p>
        <h1>Connectez-vous à SIGASP</h1>
        <p className="page-lede">
          La session reste en mémoire dans cet onglet. Une nouvelle connexion sera
          demandée après rechargement de la page.
        </p>
      </header>

      <SurfaceCard title="Authentification" headingLevel={2}>
        {recoveringPassword ? (
          <PasswordRecoveryCompleteForm
            api={api}
            initialTenantCode={tenantCode}
            initialEmail={email}
            onBack={() => setRecoveringPassword(false)}
          />
        ) : (
          <>
        {sessionNotice && (
          <AlertMessage variant="warning" title="Session terminée">
            {sessionNotice}
          </AlertMessage>
        )}
        {error && (
          <AlertMessage
            title="Connexion impossible"
            requestId={error.requestId}
          >
            {error.message}
          </AlertMessage>
        )}
        <form className="field-stack" onSubmit={handleSubmit}>
          <TextField
            id="tenant-code"
            label="Code organisation"
            autoComplete="organization"
            value={tenantCode}
            onChange={(event) => setTenantCode(event.target.value)}
            required
            maxLength={80}
          />
          <TextField
            id="email"
            label="Adresse e-mail"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            maxLength={254}
          />
          <TextField
            id="password"
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            maxLength={1024}
          />
          {requiresMfaCode && (
            <TextField
              id="mfa-code"
              label="Code MFA ou code de secours"
              inputMode="text"
              autoComplete="one-time-code"
              value={mfaCode}
              onChange={(event) => setMfaCode(event.target.value)}
              required
              maxLength={23}
              hint="Code TOTP à 6 chiffres ou code de secours au format 0000-0000-0000-0000-0000."
            />
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
        <p className="form-actions">
          <Button type="button" variant="secondary" onClick={() => {
            setRecoveringPassword(true);
            setPassword("");
            setMfaCode("");
            setRequiresMfaCode(false);
            setError(null);
          }}>
            Mot de passe oublié ?
          </Button>
        </p>
          </>
        )}
      </SurfaceCard>
    </div>
  );
}
