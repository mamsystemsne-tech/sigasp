"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "./AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { Button } from "../ui/button.jsx";
import { ApiKeyCreateForm } from "./ApiKeyCreateForm.jsx";
import { ApiKeyRevokeForm } from "./ApiKeyRevokeForm.jsx";

const API_KEY_PAGE_SIZE = 25;

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function ApiKeysWorkspace() {
  const { api, user } = useAuth();
  const canReadApiKeys = hasPermission(user, "api-keys:manage");
  const [pageNumber, setPageNumber] = useState(1);
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reload, setReload] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [createdSecret, setCreatedSecret] = useState("");
  const [revokingKey, setRevokingKey] = useState(null);
  const [mutationBusy, setMutationBusy] = useState(false);
  const [mutationError, setMutationError] = useState(null);

  useEffect(() => {
    if (!canReadApiKeys) return undefined;
    let active = true;
    setLoading(true);
    setError(null);
    setPageData(null);
    api.listApiKeys(pageNumber, API_KEY_PAGE_SIZE)
      .then((result) => {
        if (active) setPageData(result);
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
  }, [api, canReadApiKeys, pageNumber, reload]);

  async function createKey(payload) {
    setMutationBusy(true);
    setMutationError(null);
    try {
      const result = await api.createApiKey(payload);
      setCreatedSecret(result.apiKey);
      setShowCreate(true);
      setReload((current) => current + 1);
    } catch (requestError) {
      const safeError = describeApiError(requestError);
      setMutationError(safeError);
      throw safeError;
    } finally {
      setMutationBusy(false);
    }
  }

  async function revokeKey(keyId, payload) {
    setMutationBusy(true);
    setMutationError(null);
    try {
      await api.revokeApiKey(keyId, payload);
      setRevokingKey(null);
      setCreatedSecret("");
      setReload((current) => current + 1);
    } catch (requestError) {
      const safeError = describeApiError(requestError);
      setMutationError(safeError);
      throw safeError;
    } finally {
      setMutationBusy(false);
    }
  }

  const permittedScopes = (user?.permissions || []).filter((permission) => (
    !permission.startsWith("auth:")
    && !permission.startsWith("users:")
    && !permission.startsWith("api-keys:")
    && permission !== "offline:devices:manage"
  ));

  const columns = [
    { key: "name", label: "Nom" },
    {
      key: "permissions",
      label: "Permissions",
      render: (key) => key.permissions.join(", "),
    },
    {
      key: "created_at",
      label: "Créée le",
      render: (key) => formatDateTime(key.created_at),
    },
    {
      key: "expires_at",
      label: "Expire le",
      render: (key) => formatDateTime(key.expires_at),
    },
    {
      key: "last_used_at",
      label: "Dernière utilisation",
      render: (key) => formatDateTime(key.last_used_at),
    },
    {
      key: "revoked_at",
      label: "Révoquée le",
      render: (key) => formatDateTime(key.revoked_at),
    },
    {
      key: "action",
      label: "Action",
      render: (key) => key.revoked_at ? <span>Déjà révoquée</span> : (
        <Button type="button" variant="secondary" disabled={mutationBusy}
          aria-label={`Révoquer la clé ${key.name}`} onClick={() => {
            setMutationError(null);
            setCreatedSecret("");
            setShowCreate(false);
            setRevokingKey(key);
          }}>Révoquer</Button>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <header id="api-keys" className="page-heading" aria-labelledby="api-keys-heading">
        <p className="eyebrow">Sécurité · consultation</p>
        <h2 id="api-keys-heading">Clés API</h2>
        <p className="page-lede">
          Consultez et administrez les cles API de votre organisation. La creation
          exige votre mot de passe et un code MFA; le secret complet est montre
          une seule fois en memoire. Les listes ne conservent que les metadonnees.
        </p>
      </header>

      {!canReadApiKeys && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder api-keys:manage pour consulter les clés API.
        </AlertMessage>
      )}

      {canReadApiKeys && (
        <>
        {mutationError && <AlertMessage title="Action sur une clé impossible" requestId={mutationError.requestId}>{mutationError.message}</AlertMessage>}
        {showCreate && <ApiKeyCreateForm scopes={permittedScopes} onSubmit={createKey} busy={mutationBusy} secret={createdSecret} onDismiss={() => { setCreatedSecret(""); setShowCreate(false); }} />}
        {revokingKey && <ApiKeyRevokeForm apiKey={revokingKey} onSubmit={revokeKey} onCancel={() => setRevokingKey(null)} busy={mutationBusy} />}
        <section className="section-stack" aria-labelledby="api-keys-list-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Identifiants machine</p>
              <h3 id="api-keys-list-title">Répertoire des clés API</h3>
            </div>
            <span>{pageData?.pagination.total ?? "—"} clé(s)</span>
            <Button type="button" disabled={Boolean(revokingKey)} onClick={() => { setRevokingKey(null); setCreatedSecret(""); setShowCreate((current) => !current); }}>{showCreate ? "Fermer le formulaire" : "Nouvelle clé API"}</Button>
          </div>

          {error && (
            <AlertMessage title="Clés API indisponibles" requestId={error.requestId}>
              {error.message}
            </AlertMessage>
          )}
          {loading && <p className="loading-note" role="status">Chargement des clés API…</p>}
          {!loading && pageData && (
            <>
              {pageData.data.length ? (
                <DataTable
                  caption="Répertoire des clés API"
                  columns={columns}
                  rows={pageData.data}
                  rowKey={(key) => key.id}
                />
              ) : (
                <EmptyState
                  title="Aucune clé API"
                  description="Les clés API autorisées apparaîtront ici."
                />
              )}
              <PaginationControls
                page={pageData.pagination.page}
                totalPages={pageData.pagination.pages}
                onChange={setPageNumber}
                disabled={loading}
              />
            </>
          )}
        </section>
        </>
      )}
    </div>
  );
}
