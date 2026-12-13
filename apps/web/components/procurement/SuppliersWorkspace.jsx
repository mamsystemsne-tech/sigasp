"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { StatusBadge } from "../ui/status-badge.jsx";
import { SupplierForm } from "./SupplierForm.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

export function SuppliersWorkspace() {
  const { api, user } = useAuth();
  const canReadSuppliers = hasPermission(user, "procurement:read");
  const [pageNumber, setPageNumber] = useState(1);
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [supplierPage, setSupplierPage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const canCreate = hasPermission(user, "procurement:suppliers:create");
  const canUpdate = hasPermission(user, "procurement:suppliers:update");
  const canDeactivate = hasPermission(user, "procurement:suppliers:delete");
  const [formSupplier, setFormSupplier] = useState(undefined);
  const [pendingDeactivate, setPendingDeactivate] = useState(null);
  const [notice, setNotice] = useState("");
  const [mutationError, setMutationError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!canReadSuppliers) return undefined;
    let activeRequest = true;
    setLoading(true);
    setError(null);
    setSupplierPage(null);
    api.listSuppliers(pageNumber, search, active)
      .then((result) => {
        if (activeRequest) setSupplierPage(result);
      })
      .catch((requestError) => {
        if (activeRequest) setError(describeApiError(requestError));
      })
      .finally(() => {
        if (activeRequest) setLoading(false);
      });
    return () => {
      activeRequest = false;
    };
  }, [active, api, canReadSuppliers, pageNumber, search, refreshKey]);

  async function deactivateSupplier(supplier) {
    setMutationError(null);
    try {
      await api.deactivateSupplier(supplier.id, supplier.version);
      setPendingDeactivate(null);
      setNotice(`Fournisseur ${supplier.code} désactivé.`);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setMutationError(describeApiError(requestError));
    }
  }

  const columns = [
    { key: "code", label: "Code" },
    { key: "name", label: "Fournisseur" },
    { key: "email", label: "E-mail", render: (supplier) => supplier.email || "—" },
    { key: "phone", label: "Téléphone", render: (supplier) => supplier.phone || "—" },
    {
      key: "registrationNumber",
      label: "N° d’enregistrement",
      render: (supplier) => supplier.registrationNumber || "—",
    },
    {
      key: "isActive",
      label: "État",
      render: (supplier) => (
        <StatusBadge variant={supplier.isActive ? "success" : "neutral"}>
          {supplier.isActive ? "Actif" : "Inactif"}
        </StatusBadge>
      ),
    },
  ];
  if (canUpdate || canDeactivate) columns.push({
    key: "actions",
    label: "Actions",
    render: (supplier) => (
      <div className="table-actions">
        {canUpdate && <Button type="button" variant="secondary" onClick={() => {
          setMutationError(null); setFormSupplier(supplier);
        }}>Modifier</Button>}
        {canDeactivate && supplier.isActive && <Button type="button" variant="secondary" onClick={() => {
          setMutationError(null); setPendingDeactivate(supplier);
        }}>Désactiver</Button>}
      </div>
    ),
  });

  function filterSuppliers(event) {
    event.preventDefault();
    setSearch(draftSearch.trim());
    setPageNumber(1);
  }

  return (
    <div className="page-stack">
      <header id="suppliers" className="page-heading" aria-labelledby="suppliers-heading">
        <p className="eyebrow">Procurement · consultation</p>
        <h2 id="suppliers-heading">Fournisseurs</h2>
        <p className="page-lede">
          Gérez le répertoire des fournisseurs de votre organisation. Les codes sont immuables et la désactivation conserve les références historiques.
        </p>
      </header>

      {!canReadSuppliers && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder procurement:read pour consulter les fournisseurs.
        </AlertMessage>
      )}

      {canReadSuppliers && (
        <section className="section-stack" aria-labelledby="suppliers-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · Référentiel</p>
              <h3 id="suppliers-title">Liste des fournisseurs</h3>
            </div>
            <span>{supplierPage?.totalItems ?? "—"} fournisseur(s)</span>
            {canCreate && <Button type="button" onClick={() => {
              setMutationError(null); setFormSupplier(null);
            }}>Nouveau fournisseur</Button>}
          </div>

          {notice && <AlertMessage title="Modification enregistrée">{notice}</AlertMessage>}
          {mutationError && <AlertMessage title="Action impossible" requestId={mutationError.requestId}>{mutationError.message}</AlertMessage>}
          {formSupplier !== undefined && (
            <SupplierForm
              api={api}
              supplier={formSupplier}
              onCancel={() => setFormSupplier(undefined)}
              onSaved={(_result, message) => {
                setFormSupplier(undefined); setNotice(message); setRefreshKey((key) => key + 1);
              }}
            />
          )}
          {pendingDeactivate && (
            <aside className="confirmation-panel" aria-labelledby="supplier-deactivate-title">
              <h3 id="supplier-deactivate-title">Désactiver {pendingDeactivate.code} ?</h3>
              <p>Le fournisseur ne pourra plus être utilisé pour de nouvelles offres. Les commandes, factures et historiques existants sont conservés.</p>
              <div className="form-actions">
                <Button type="button" onClick={() => deactivateSupplier(pendingDeactivate)}>Confirmer la désactivation</Button>
                <Button type="button" variant="secondary" onClick={() => setPendingDeactivate(null)}>Annuler</Button>
              </div>
            </aside>
          )}

          <form className="stock-filter-row" onSubmit={filterSuppliers}>
            <label className="field" htmlFor="supplier-active">
              État du fournisseur
              <select
                id="supplier-active"
                value={active}
                onChange={(event) => {
                  setActive(event.target.value);
                  setPageNumber(1);
                }}
              >
                <option value="">Tous</option>
                <option value="true">Actifs</option>
                <option value="false">Inactifs</option>
              </select>
            </label>
            <label className="field" htmlFor="supplier-search">
              Code, nom ou e-mail
              <input
                id="supplier-search"
                type="search"
                value={draftSearch}
                maxLength={120}
                onChange={(event) => setDraftSearch(event.target.value)}
              />
            </label>
            <Button type="submit" variant="secondary" disabled={loading}>
              Filtrer les fournisseurs
            </Button>
          </form>

          {error && (
            <AlertMessage title="Fournisseurs indisponibles" requestId={error.requestId}>
              {error.message}
            </AlertMessage>
          )}
          {loading && <p className="loading-note" role="status">Chargement des fournisseurs…</p>}
          {!loading && supplierPage && (
            <>
              <DataTable
                caption="Répertoire des fournisseurs"
                columns={columns}
                rows={supplierPage.items}
                rowKey={(supplier) => supplier.id}
                emptyTitle="Aucun fournisseur"
                emptyDescription="Aucun fournisseur ne correspond aux filtres."
              />
              <PaginationControls
                page={supplierPage.page}
                totalPages={supplierPage.totalPages}
                onChange={setPageNumber}
                disabled={loading}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
