"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "./AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";
import { Button } from "../ui/button.jsx";
import { MfaRecoveryStepUpForm } from "./MfaRecoveryStepUpForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function MfaRecoveryRequestsWorkspace() {
  const { api, user } = useAuth();
  const canReadRequests = hasPermission(user, "users:mfa:recover");
  const [requests, setRequests] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [approvingRequest, setApprovingRequest] = useState(null);
  const [actionMessage, setActionMessage] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    if (!canReadRequests) return undefined;
    let active = true;
    setLoading(true);
    setError(null);
    setRequests(null);
    api.listMfaRecoveryRequests()
      .then((result) => {
        if (active) setRequests(result);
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
  }, [api, canReadRequests, refreshVersion]);

  const columns = [
    { key: "target_display_name", label: "Compte concerné" },
    { key: "requested_by_display_name", label: "Demandée par" },
    { key: "case_reference", label: "Référence de dossier" },
    {
      key: "created_at",
      label: "Demandée le",
      render: (request) => formatDateTime(request.created_at),
    },
    {
      key: "expires_at",
      label: "Expire le",
      render: (request) => formatDateTime(request.expires_at),
    },
    {
      key: "action",
      label: "Action",
      render: (request) => (
        <Button
          type="button"
          variant="secondary"
          disabled={approvingRequest !== null}
          onClick={() => {
            setApprovingRequest(request);
            setActionMessage("");
          }}
          aria-label={`Approuver la récupération MFA de ${request.target_display_name}`}
        >
          Approuver
        </Button>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <header
        id="mfa-recovery-requests"
        className="page-heading"
        aria-labelledby="mfa-recovery-requests-heading"
      >
        <p className="eyebrow">Sécurité · double contrôle opérateur</p>
        <h2 id="mfa-recovery-requests-heading">Récupérations MFA</h2>
        <p className="page-lede">
          Les demandes valides viennent d’autres administrateurs. Une approbation exige votre mot de passe, un step-up MFA distinct et la même référence de dossier.
        </p>
      </header>

      {!canReadRequests && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder users:mfa:recover pour consulter les demandes MFA.
        </AlertMessage>
      )}

      {canReadRequests && (
        <section className="section-stack" aria-labelledby="mfa-recovery-queue-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Contrôle opérateur</p>
              <h3 id="mfa-recovery-queue-title">Demandes en attente</h3>
            </div>
            <span>{requests?.length ?? "—"} demande(s)</span>
          </div>

          <AlertMessage variant="warning" title="Vérification hors bande requise">
            La référence de dossier ne prouve pas l’identité de la personne. La vérification hors bande reste obligatoire avant l’approbation.
          </AlertMessage>

          {error && (
            <AlertMessage title="Demandes MFA indisponibles" requestId={error.requestId}>
              {error.message}
            </AlertMessage>
          )}
          {loading && (
            <p className="loading-note" role="status">
              Chargement des demandes MFA…
            </p>
          )}
          {!loading && requests && (requests.length ? (
            <DataTable
              caption="Demandes de récupération MFA en attente"
              columns={columns}
              rows={requests}
              rowKey={(request) => request.id}
            />
          ) : (
            <EmptyState
              title="Aucune demande en attente"
              description="Aucune demande valide d’un autre administrateur n’est disponible."
            />
          ))}
          {actionMessage && <p role="status">{actionMessage}</p>}
          {approvingRequest && <MfaRecoveryStepUpForm
            api={api}
            request={approvingRequest}
            onCancel={() => setApprovingRequest(null)}
            onCompleted={() => {
              setApprovingRequest(null);
              setActionMessage("Le facteur MFA a été réinitialisé; les sessions et clés API de la cible ont été révoquées. Son prochain accès exigera un nouvel enrôlement.");
              setRefreshVersion((current) => current + 1);
            }}
          />}
        </section>
      )}
    </div>
  );
}
