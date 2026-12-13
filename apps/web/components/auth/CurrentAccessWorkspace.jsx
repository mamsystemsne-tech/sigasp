"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "./AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

export function CurrentAccessWorkspace() {
  const { api, user } = useAuth();
  const canReadPrincipal = hasPermission(user, "auth:read");
  const [principal, setPrincipal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!canReadPrincipal) return undefined;
    let active = true;
    setLoading(true);
    setError(null);
    setPrincipal(null);
    api.getCurrentPrincipal()
      .then((result) => {
        if (active) setPrincipal(result);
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
  }, [api, canReadPrincipal]);

  return (
    <div className="page-stack">
      <header id="my-access" className="page-heading" aria-labelledby="my-access-heading">
        <p className="eyebrow">Sécurité · consultation</p>
        <h2 id="my-access-heading">Mon accès</h2>
        <p className="page-lede">
          Consultez votre identité, vos rôles et vos permissions effectives
          retournés par l’API pour la session en cours.
        </p>
      </header>

      {!canReadPrincipal && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder auth:read pour consulter ces informations.
        </AlertMessage>
      )}

      {canReadPrincipal && (
        <section className="section-stack" aria-labelledby="my-access-profile-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Principal authentifié</p>
              <h3 id="my-access-profile-title">Identité et accès</h3>
            </div>
          </div>

          {error && (
            <AlertMessage title="Identité indisponible" requestId={error.requestId}>
              {error.message}
            </AlertMessage>
          )}
          {loading && (
            <p className="loading-note" role="status">
              Chargement de votre identité…
            </p>
          )}

          {!loading && principal && (
            <>
              <dl>
                <dt>Nom affiché</dt>
                <dd>{principal.displayName}</dd>
                <dt>Adresse e-mail</dt>
                <dd>{principal.email}</dd>
                {principal.authenticationMethod && (
                  <>
                    <dt>Méthode d’authentification</dt>
                    <dd><code>{principal.authenticationMethod}</code></dd>
                  </>
                )}
              </dl>

              <div className="section-stack">
                <h4>Rôles effectifs</h4>
                <ul className="list-plain" aria-label="Rôles effectifs">
                  {principal.roles.map((role) => <li key={role}><code>{role}</code></li>)}
                </ul>
              </div>

              <div className="section-stack">
                <h4>Permissions effectives</h4>
                <ul className="list-plain" aria-label="Permissions effectives">
                  {[...principal.permissions].sort().map((permission) => (
                    <li key={permission}><code>{permission}</code></li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
