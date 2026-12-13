"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";

export function ServiceHealthWorkspace() {
  const { api } = useAuth();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function checkHealth() {
    setLoading(true);
    setHealth(null);
    setError(null);
    try {
      setHealth(await api.getHealth());
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <header id="service-health" className="page-heading" aria-labelledby="service-health-heading">
        <p className="eyebrow">Plateforme · disponibilité</p>
        <h2 id="service-health-heading">État des services</h2>
        <p className="page-lede">
          Vérifiez la disponibilité de l’API et de PostgreSQL. La requête est
          lancée uniquement à votre demande.
        </p>
      </header>

      <section className="section-stack" aria-labelledby="service-health-check-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">01 · Diagnostic public</p>
            <h3 id="service-health-check-title">API et base de données</h3>
          </div>
          <Button onClick={checkHealth} disabled={loading}>
            {loading ? "Vérification…" : "Vérifier maintenant"}
          </Button>
        </div>

        {loading && (
          <p className="loading-note" role="status">
            Vérification de l’API et de PostgreSQL…
          </p>
        )}
        {error && (
          <AlertMessage title="État des services indisponible" requestId={error.requestId}>
            {error.message}
          </AlertMessage>
        )}
        {health && (
          <dl aria-label="État des services">
            <dt>API</dt>
            <dd><code>{health.status}</code></dd>
            <dt>PostgreSQL</dt>
            <dd><code>{health.database}</code></dd>
            <dt>Durée du processus API</dt>
            <dd>{Math.floor(health.uptime)} s</dd>
          </dl>
        )}
      </section>
    </div>
  );
}
