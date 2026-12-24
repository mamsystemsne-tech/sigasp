"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider.jsx";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { MfaRecoveryStepUpForm } from "./MfaRecoveryStepUpForm.jsx";
import { PasswordRecoveryIssueForm } from "./PasswordRecoveryIssueForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

export function UserDirectoryWorkspace() {
  const { api, user } = useAuth();
  const allowed = hasPermission(user, "users:read");
  const canUpdate = hasPermission(user, "users:update");
  const canRequestMfaRecovery = hasPermission(user, "users:mfa:recover");
  const canRecoverPassword = hasPermission(user, "users:recover");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionMessage, setActionMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [recoveryTarget, setRecoveryTarget] = useState(null);
  const [passwordRecoveryTarget, setPasswordRecoveryTarget] = useState(null);
  const [editedName, setEditedName] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    if (!allowed) return undefined;
    let live = true;
    setBusy(true);
    setError(null);
    api.listUsers({ page, search, isActive: active === "" ? undefined : active === "true" })
      .then((value) => { if (live) setResult(value); })
      .catch((failure) => { if (live) setError(describeApiError(failure)); })
      .finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [api, allowed, page, search, active, refreshVersion]);

  async function updateUser(item, payload, successMessage) {
    setUpdatingId(item.id);
    setActionError(null);
    setActionMessage("");
    try {
      await api.updateUser(item.id, { expectedVersion: item.version, ...payload });
      setEditingId(null);
      setActionMessage(successMessage);
      setRefreshVersion((current) => current + 1);
    } catch (failure) {
      setActionError(describeApiError(failure));
    } finally {
      setUpdatingId(null);
    }
  }

  function changeActiveState(item) {
    const nextState = !item.is_active;
    if (!nextState && !window.confirm(`Désactiver le compte de ${item.display_name} ? Ses sessions actives seront révoquées.`)) return;
    updateUser(item, { isActive: nextState }, nextState
      ? "Le compte a été activé."
      : "Le compte a été désactivé et ses sessions révoquées.");
  }

  if (!allowed) return null;
  const rows = result?.data || [];
  const columns = [
    {
      key: "display_name",
      label: "Nom",
      render: (item) => editingId === item.id ? (
        <div className="inline-actions">
          <label className="sr-only" htmlFor="edit-user-name">Nom affiché</label>
          <input id="edit-user-name" value={editedName} maxLength={180} onChange={(event) => setEditedName(event.target.value)} />
          <Button type="button" disabled={updatingId === item.id || !editedName.trim()} onClick={() => updateUser(item, { displayName: editedName }, "Les informations du compte ont été mises à jour.")}>Enregistrer</Button>
          <Button type="button" variant="secondary" disabled={updatingId === item.id} onClick={() => setEditingId(null)}>Annuler</Button>
        </div>
      ) : item.display_name,
    },
    { key: "email", label: "E-mail" },
    { key: "roles", label: "Rôles", render: (item) => item.roles.join(", ") },
    { key: "active", label: "État", render: (item) => item.is_active ? "Actif" : "Inactif" },
    { key: "created_at", label: "Créé le", render: (item) => new Date(item.created_at).toLocaleDateString("fr-FR") },
    ...(canUpdate ? [{
      key: "actions",
      label: "Actions",
      render: (item) => (
        <div className="inline-actions">
          {editingId !== item.id && <Button type="button" variant="secondary" disabled={updatingId !== null} onClick={() => { setEditingId(item.id); setEditedName(item.display_name); setActionError(null); }} aria-label={`Modifier ${item.display_name}`}>Modifier</Button>}
          <Button type="button" variant={item.is_active ? "secondary" : "primary"} disabled={updatingId !== null || (!item.is_active && item.id === user.id)} onClick={() => changeActiveState(item)} aria-label={item.is_active ? `Désactiver ${item.display_name}` : `Activer ${item.display_name}`}>
            {updatingId === item.id ? "Mise à jour…" : item.is_active ? "Désactiver" : "Activer"}
          </Button>
        </div>
      ),
    }] : []),
    ...(canRequestMfaRecovery ? [{
      key: "mfaRecovery",
      label: "MFA",
      render: (item) => item.is_active && item.id !== user.id ? (
        <Button
          type="button"
          variant="secondary"
          disabled={updatingId !== null || recoveryTarget !== null || passwordRecoveryTarget !== null}
          onClick={() => {
            setRecoveryTarget(item);
            setActionError(null);
            setActionMessage("");
          }}
          aria-label={`Demander une récupération MFA pour ${item.display_name}`}
        >
          Demander récupération MFA
        </Button>
      ) : "—",
    }] : []),
    ...(canRecoverPassword ? [{
      key: "passwordRecovery",
      label: "Mot de passe",
      render: (item) => item.is_active ? (
        <Button
          type="button"
          variant="secondary"
          disabled={updatingId !== null || passwordRecoveryTarget !== null || recoveryTarget !== null}
          onClick={() => {
            setPasswordRecoveryTarget(item);
            setActionError(null);
            setActionMessage("");
          }}
          aria-label={`Émettre un jeton de récupération pour ${item.display_name}`}
        >
          Récupérer le mot de passe
        </Button>
      ) : "—",
    }] : []),
  ];

  return (
    <section id="user-directory" className="section-stack" aria-labelledby="user-directory-heading">
      <header className="page-heading">
        <p className="eyebrow">Sécurité · comptes du tenant</p>
        <h2 id="user-directory-heading">Répertoire utilisateurs</h2>
        <p className="page-lede">Consultez et gérez les comptes du tenant. Les identifiants secrets ne sont jamais exposés.</p>
      </header>
      <LibraryFormPanel id="user-directory-panel" title="Comptes" description="Résultats limités au tenant courant et paginés côté serveur.">
        {error && <AlertMessage title="Chargement impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        {actionError && <AlertMessage title="Modification impossible" requestId={actionError.requestId}>{actionError.message}</AlertMessage>}
        {actionMessage && <p role="status">{actionMessage}</p>}
        <form className="form-grid form-grid--two" onSubmit={(event) => { event.preventDefault(); setPage(1); }}>
          <label className="field"><span className="field__label">Recherche</span><input value={search} maxLength={120} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Nom ou adresse e-mail" /></label>
          <label className="field"><span className="field__label">État</span><select value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }}><option value="">Tous les comptes</option><option value="true">Actifs</option><option value="false">Inactifs</option></select></label>
        </form>
        <DataTable caption="Utilisateurs du tenant" columns={columns} rows={rows} rowKey={(item) => item.id}
          emptyTitle={busy ? "Chargement" : "Aucun utilisateur trouvé"}
          emptyDescription={busy ? "Lecture du répertoire." : "Modifiez les filtres ou la recherche."} />
        {recoveryTarget && <MfaRecoveryStepUpForm
          api={api}
          targetUser={recoveryTarget}
          onCancel={() => setRecoveryTarget(null)}
          onCompleted={() => {
            setRecoveryTarget(null);
            setActionMessage("La demande MFA est créée pour 30 minutes. Un second administrateur distinct doit l’approuver.");
          }}
        />}
        {passwordRecoveryTarget && <PasswordRecoveryIssueForm
          api={api}
          targetUser={passwordRecoveryTarget}
          onCancel={() => setPasswordRecoveryTarget(null)}
        />}
        <p role="status">{busy ? "Chargement…" : `${result?.pagination.total ?? 0} compte(s)`}</p>
        <PaginationControls page={page} totalPages={result?.pagination.pages || 0} disabled={busy || updatingId !== null} onChange={setPage} />
        <Button type="button" variant="secondary" disabled={busy || updatingId !== null} onClick={() => setRefreshVersion((current) => current + 1)}>Actualiser</Button>
      </LibraryFormPanel>
    </section>
  );
}
