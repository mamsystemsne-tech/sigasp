"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider.jsx";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function hasReadPermission(user) {
  return Array.isArray(user?.permissions) && user.permissions.includes("users:read");
}

export function UserDirectoryWorkspace() {
  const { api, user } = useAuth();
  const allowed = hasReadPermission(user);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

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
  }, [api, allowed, page, search, active]);

  if (!allowed) return null;
  const rows = result?.data || [];
  return (
    <section id="user-directory" className="section-stack" aria-labelledby="user-directory-heading">
      <header className="page-heading">
        <p className="eyebrow">Sécurité · comptes du tenant</p>
        <h2 id="user-directory-heading">Répertoire utilisateurs</h2>
        <p className="page-lede">Consultez les métadonnées et rôles attribués. Les identifiants secrets ne sont jamais exposés.</p>
      </header>
      <LibraryFormPanel id="user-directory-panel" title="Comptes" description="Résultats limités au tenant courant et paginés côté serveur.">
        {error && <AlertMessage title="Chargement impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <form className="form-grid form-grid--two" onSubmit={(event) => { event.preventDefault(); setPage(1); }}>
          <label className="field"><span className="field__label">Recherche</span><input value={search} maxLength={120} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Nom ou adresse e-mail" /></label>
          <label className="field"><span className="field__label">État</span><select value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }}><option value="">Tous les comptes</option><option value="true">Actifs</option><option value="false">Inactifs</option></select></label>
        </form>
        <DataTable caption="Utilisateurs du tenant"
          columns={[
            { key: "display_name", label: "Nom" }, { key: "email", label: "E-mail" },
            { key: "roles", label: "Rôles", render: (item) => item.roles.join(", ") },
            { key: "active", label: "État", render: (item) => item.is_active ? "Actif" : "Inactif" },
            { key: "created_at", label: "Créé le", render: (item) => new Date(item.created_at).toLocaleDateString("fr-FR") },
          ]}
          rows={rows} rowKey={(item) => item.id} emptyTitle={busy ? "Chargement" : "Aucun utilisateur trouvé"}
          emptyDescription={busy ? "Lecture du répertoire." : "Modifiez les filtres ou la recherche."} />
        <p role="status">{busy ? "Chargement…" : `${result?.pagination.total ?? 0} compte(s)`}</p>
        <PaginationControls page={page} totalPages={result?.pagination.pages || 0} disabled={busy} onChange={setPage} />
        <Button type="button" variant="secondary" disabled={busy} onClick={() => setPage(1)}>Actualiser</Button>
      </LibraryFormPanel>
    </section>
  );
}
