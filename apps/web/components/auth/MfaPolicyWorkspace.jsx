"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "./AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

export function MfaPolicyWorkspace() {
  const { api, user } = useAuth();
  const canReadPolicy = hasPermission(user, "auth:mfa:manage");
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!canReadPolicy) return undefined;
    let active = true;
    setLoading(true);
    setError(null);
    setPolicy(null);
    api.getMfaPolicy()
      .then((result) => {
        if (active) setPolicy(result);
      })
      .catch((requestError) => {
        if (active) setError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, canReadPolicy]);

  return (
    <div className="page-stack">
      <header id="mfa-policy" className="page-heading" aria-labelledby="mfa-policy-heading">
        <p className="eyebrow">Sécurité · consultation</p>
        <h2 id="mfa-policy-heading">Politique MFA</h2>
        <p className="page-lede">
          Consultez les rôles soumis à l’enrôlement MFA obligatoire pour votre
          organisation. Cette page ne modifie pas la politique.
        </p>
      </header>

      {!canReadPolicy && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder auth:mfa:manage pour consulter la politique MFA.
        </AlertMessage>
      )}

      {canReadPolicy && (
        <section className="section-stack" aria-labelledby="mfa-policy-roles-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Enrôlement</p>
              <h3 id="mfa-policy-roles-title">Rôles concernés</h3>
            </div>
          </div>

          {error && (
            <AlertMessage title="Politique MFA indisponible" requestId={error.requestId}>
              {error.message}
            </AlertMessage>
          )}
          {loading && <p className="loading-note" role="status">Chargement de la politique MFA…</p>}
          {!loading && policy && (policy.requiredRoles.length ? (
            <ul className="list-plain" aria-label="Rôles soumis au MFA obligatoire">
              {policy.requiredRoles.map((role) => <li key={role}><code>{role}</code></li>)}
            </ul>
          ) : (
            <EmptyState
              title="Aucun rôle configuré"
              description="Aucun rôle n’est actuellement soumis à l’enrôlement MFA obligatoire."
            />
          ))}
        </section>
      )}
    </div>
  );
}
