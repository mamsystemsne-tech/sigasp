"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "./AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";

const supportedRoles = [
  ["ORG_ADMIN", "Administrateur du tenant"],
  ["STOCK_MANAGER", "Gestionnaire de stock"],
  ["STOCK_VIEWER", "Lecteur de stock"],
  ["WORKFLOW_MANAGER", "Gestionnaire Workflow"],
  ["PROCUREMENT_MANAGER", "Gestionnaire Procurement"],
  ["FINANCE_MANAGER", "Gestionnaire Finance"],
  ["FINANCE_VIEWER", "Lecteur Finance"],
];

const initialValues = { email: "", displayName: "", role: "STOCK_MANAGER", password: "", confirmPassword: "" };

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

export function UserProvisioningWorkspace() {
  const { api, user } = useAuth();
  const canCreateUsers = hasPermission(user, "users:create");
  const [values, setValues] = useState(initialValues);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);
  const [createdPassword, setCreatedPassword] = useState("");

  useEffect(() => {
    if (!createdPassword) return undefined;
    const timeout = window.setTimeout(() => setCreatedPassword(""), 60_000);
    const clearOnNavigation = () => setCreatedPassword("");
    window.addEventListener("hashchange", clearOnNavigation);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("hashchange", clearOnNavigation);
    };
  }, [createdPassword]);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
    setCreated(null);
    setCreatedPassword("");
  }

  async function submit(event) {
    event.preventDefault();
    if (values.password !== values.confirmPassword) {
      setError({ message: "Les deux mots de passe ne correspondent pas." });
      return;
    }
    setBusy(true);
    setError(null);
    setCreated(null);
    try {
      const result = await api.createUser({
        email: values.email,
        displayName: values.displayName,
        role: values.role,
        password: values.password,
      });
      setCreated(result);
      setCreatedPassword(values.password);
      setValues(initialValues);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack">
      <header id="user-provisioning" className="page-heading" aria-labelledby="user-provisioning-heading">
        <p className="eyebrow">Sécurité · administration des comptes</p>
        <h2 id="user-provisioning-heading">Créer un utilisateur</h2>
        <p className="page-lede">
          Créez un compte dans votre tenant avec un rôle pris en charge par l’API.
          Le mot de passe initial est transmis uniquement à la création et n’est pas conservé dans cette interface.
        </p>
      </header>

      {!canCreateUsers && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder users:create pour créer un utilisateur.
        </AlertMessage>
      )}

      {canCreateUsers && (
        <section className="section-stack" aria-labelledby="user-provisioning-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Provisionnement</p>
              <h3 id="user-provisioning-title">Nouveau compte</h3>
            </div>
          </div>
          {created && (
            <AlertMessage title="Utilisateur créé">
              Le compte {created.email} a reçu le rôle {created.roles?.join(", ")}.
            </AlertMessage>
          )}
          {createdPassword && (
            <section className="library-form-panel" aria-labelledby="created-user-password-title">
              <header className="library-form-panel__header">
                <h3 id="created-user-password-title">Mot de passe initial — affichage temporaire</h3>
                <p>Transmettez-le au propriétaire par le canal approuvé de votre organisation. Il sera effacé après une minute ou en quittant cet écran.</p>
              </header>
              <div className="library-form-panel__body section-stack">
                <p><code className="api-key-secret" aria-label="Mot de passe initial à remettre">{createdPassword}</code></p>
                <Button type="button" variant="secondary" onClick={() => setCreatedPassword("")}>
                  Effacer le mot de passe initial
                </Button>
              </div>
            </section>
          )}
          <LibraryFormPanel
            id="user-provisioning-form-panel"
            title="Informations du compte"
            description="Le serveur impose l’unicité de l’adresse dans le tenant, valide le rôle et enregistre l’action d’administration."
          >
            <form className="field-stack" onSubmit={submit}>
              {error && <AlertMessage title="Création impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
              <div className="form-grid form-grid--two">
                <TextField id="provision-user-email" label="Adresse e-mail" type="email"
                  autoComplete="off" maxLength={254} value={values.email}
                  onChange={(event) => update("email", event.target.value)} required />
                <TextField id="provision-user-display-name" label="Nom affiché"
                  autoComplete="off" maxLength={180} value={values.displayName}
                  onChange={(event) => update("displayName", event.target.value)} required />
                <SelectField id="provision-user-role" label="Rôle" value={values.role}
                  onChange={(event) => update("role", event.target.value)} required>
                  {supportedRoles.map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                </SelectField>
                <TextField id="provision-user-password" label="Mot de passe initial" type="password"
                  autoComplete="new-password" minLength={12} maxLength={1024} value={values.password}
                  onChange={(event) => update("password", event.target.value)} required />
                <TextField id="provision-user-password-confirm" label="Confirmer le mot de passe" type="password"
                  autoComplete="new-password" minLength={12} maxLength={1024} value={values.confirmPassword}
                  onChange={(event) => update("confirmPassword", event.target.value)} required />
              </div>
              <p className="field-hint">
                Ce formulaire ne transmet pas d’invitation par courriel. Organisez la remise du mot de passe hors bande. Les comptes soumis à la politique MFA du tenant devront enrôler leur facteur.
              </p>
              <div className="button-row">
                <Button type="submit" disabled={busy}>{busy ? "Création…" : "Créer le compte"}</Button>
                <Button type="button" variant="secondary" disabled={busy}
                  onClick={() => { setValues(initialValues); setError(null); setCreated(null); setCreatedPassword(""); }}>
                  Effacer le formulaire
                </Button>
              </div>
            </form>
          </LibraryFormPanel>
        </section>
      )}
    </div>
  );
}
