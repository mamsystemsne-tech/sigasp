"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { PaginationControls } from "../ui/PaginationControls.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { StockMasterForm } from "./StockMasterForm.jsx";
import { StockMovementForm } from "./StockMovementForm.jsx";

const TITLES = { product: "produit", warehouse: "entrepôt", location: "emplacement" };

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function StockWorkspace() {
  const { api, user } = useAuth();
  const canReadStock = hasPermission(user, "stock:read");
  const canCreateStock = hasPermission(user, "stock:create");
  const canUpdateProducts = hasPermission(user, "stock:products:update");
  const canUpdateWarehouses = hasPermission(user, "stock:warehouses:update");
  const canUpdateLocations = hasPermission(user, "stock:locations:update");
  const [productSearchInput, setProductSearchInput] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productPage, setProductPage] = useState(1);
  const [productPageData, setProductPageData] = useState(null);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [balance, setBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState(null);
  const [warehousePage, setWarehousePage] = useState(1);
  const [warehouseActivity, setWarehouseActivity] = useState("");
  const [warehousePageData, setWarehousePageData] = useState(null);
  const [warehousesLoading, setWarehousesLoading] = useState(false);
  const [warehousesError, setWarehousesError] = useState(null);
  const [locationPage, setLocationPage] = useState(1);
  const [locationActivity, setLocationActivity] = useState("");
  const [locationPageData, setLocationPageData] = useState(null);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState(null);
  const [movementPage, setMovementPage] = useState(1);
  const [movementOperation, setMovementOperation] = useState("");
  const [movementPageData, setMovementPageData] = useState(null);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementsError, setMovementsError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [masterForm, setMasterForm] = useState(null);
  const [activeWarehouses, setActiveWarehouses] = useState([]);
  const [pendingDeactivation, setPendingDeactivation] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!canReadStock) return undefined;

    let active = true;
    setProductsLoading(true);
    setProductsError(null);
    setProductPageData(null);
    api.listStockProducts(productPage, productSearch)
      .then((result) => {
        if (active) setProductPageData(result);
      })
      .catch((requestError) => {
        if (active) setProductsError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadStock, productPage, productSearch, refreshKey]);

  useEffect(() => {
    if (!canReadStock) return undefined;

    let active = true;
    setWarehousesLoading(true);
    setWarehousesError(null);
    setWarehousePageData(null);
    api.listStockWarehouses(warehousePage, warehouseActivity)
      .then((result) => {
        if (active) setWarehousePageData(result);
      })
      .catch((requestError) => {
        if (active) setWarehousesError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setWarehousesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadStock, warehouseActivity, warehousePage, refreshKey]);

  useEffect(() => {
    if (!canReadStock) return undefined;

    let active = true;
    setLocationsLoading(true);
    setLocationsError(null);
    setLocationPageData(null);
    api.listStockLocations(locationPage, locationActivity)
      .then((result) => {
        if (active) setLocationPageData(result);
      })
      .catch((requestError) => {
        if (active) setLocationsError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setLocationsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadStock, locationActivity, locationPage, refreshKey]);

  useEffect(() => {
    if (!canReadStock) return undefined;

    let active = true;
    setMovementsLoading(true);
    setMovementsError(null);
    setMovementPageData(null);
    api.listStockMovements(movementPage, movementOperation)
      .then((result) => {
        if (active) setMovementPageData(result);
      })
      .catch((requestError) => {
        if (active) setMovementsError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setMovementsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadStock, movementOperation, movementPage, refreshKey]);

  useEffect(() => {
    if (!canReadStock) return undefined;
    let active = true;
    api.listStockWarehouses(1, "true", 100)
      .then((result) => { if (active) setActiveWarehouses(result.items); })
      .catch(() => { if (active) setActiveWarehouses([]); });
    return () => { active = false; };
  }, [api, canReadStock, refreshKey]);

  function openMasterForm(type, record = null) {
    setMutationError(null);
    setMasterForm({ type, record });
  }

  async function deactivateMaster() {
    const { type, record } = pendingDeactivation;
    setMutationError(null);
    try {
      if (type === "product") await api.deactivateStockProduct(record.id, record.version);
      if (type === "warehouse") await api.deactivateStockWarehouse(record.id, record.version);
      if (type === "location") await api.deactivateStockLocation(record.id, record.version);
      const title = TITLES[type];
      setNotice(`${title[0].toUpperCase()}${title.slice(1)} désactivé.`);
      setPendingDeactivation(null);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setMutationError(describeApiError(requestError));
    }
  }

  useEffect(() => {
    if (!canReadStock || !selectedProduct) return undefined;

    let active = true;
    setBalanceLoading(true);
    setBalanceError(null);
    api.getStockBalance(selectedProduct.id)
      .then((result) => {
        if (active) setBalance(result);
      })
      .catch((requestError) => {
        if (active) setBalanceError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setBalanceLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadStock, selectedProduct, refreshKey]);

  function searchProducts(event) {
    event.preventDefault();
    setProductSearch(productSearchInput.trim());
    setProductPage(1);
    setSelectedProduct(null);
    setBalance(null);
  }

  const productColumns = [
    { key: "sku", label: "SKU" },
    { key: "name", label: "Produit" },
    { key: "unit", label: "Unité" },
    {
      key: "tracking",
      label: "Traçabilité",
      render: (product) => (product.lotTrackingEnabled ? "Par lot" : "Sans lot"),
    },
    {
      key: "status",
      label: "Statut",
      render: (product) => (product.isActive ? "Actif" : "Inactif"),
    },
    {
      key: "action",
      label: "Solde",
      render: (product) => (
        <Button
          variant="quiet"
          aria-label={`Consulter le solde du produit ${product.sku}`}
          onClick={() => {
            setSelectedProduct(product);
            setBalance(null);
            setBalanceError(null);
          }}
        >
          Consulter
        </Button>
      ),
    },
  ];
  if (canUpdateProducts) productColumns.push({
    key: "manage", label: "Gestion", render: (product) => (
      <div className="table-actions">
        <Button type="button" variant="secondary" onClick={() => openMasterForm("product", product)}>Modifier</Button>
        {product.isActive && <Button type="button" variant="secondary"
          onClick={() => setPendingDeactivation({ type: "product", record: product })}>Désactiver</Button>}
      </div>
    ),
  });

  const movementColumns = [
    { key: "createdAt", label: "Date", render: (movement) => formatDateTime(movement.createdAt) },
    { key: "productSku", label: "SKU" },
    { key: "productName", label: "Produit" },
    {
      key: "location",
      label: "Emplacement",
      render: (movement) => [movement.warehouseCode, movement.locationCode]
        .filter(Boolean)
        .join(" · ") || "Non localisé",
    },
    { key: "lotNumber", label: "Lot", render: (movement) => movement.lotNumber || "—" },
    {
      key: "operation",
      label: "Sens",
      render: (movement) => (movement.operation === "IN" ? "Entrée" : "Sortie"),
    },
    { key: "quantity", label: "Quantité" },
    { key: "referenceCode", label: "Référence", render: (movement) => movement.referenceCode || "—" },
  ];

  const warehouseColumns = [
    { key: "code", label: "Code" },
    { key: "name", label: "Entrepôt" },
    {
      key: "is_active",
      label: "Statut",
      render: (warehouse) => (warehouse.is_active ? "Actif" : "Inactif"),
    },
    { key: "created_at", label: "Créé le", render: (warehouse) => formatDateTime(warehouse.created_at) },
  ];
  if (canUpdateWarehouses) warehouseColumns.push({
    key: "manage", label: "Gestion", render: (warehouse) => (
      <div className="table-actions">
        <Button type="button" variant="secondary" onClick={() => openMasterForm("warehouse", warehouse)}>Modifier</Button>
        {warehouse.is_active && <Button type="button" variant="secondary"
          onClick={() => setPendingDeactivation({ type: "warehouse", record: warehouse })}>Désactiver</Button>}
      </div>
    ),
  });

  const locationColumns = [
    { key: "warehouse_code", label: "Entrepôt" },
    { key: "code", label: "Code" },
    { key: "name", label: "Emplacement" },
    {
      key: "is_virtual",
      label: "Type",
      render: (location) => (location.is_virtual ? "Virtuel" : "Physique"),
    },
    {
      key: "is_active",
      label: "Statut",
      render: (location) => (location.is_active ? "Actif" : "Inactif"),
    },
    { key: "created_at", label: "Créé le", render: (location) => formatDateTime(location.created_at) },
  ];
  if (canUpdateLocations) locationColumns.push({
    key: "manage", label: "Gestion", render: (location) => (
      <div className="table-actions">
        <Button type="button" variant="secondary" onClick={() => openMasterForm("location", location)}>Modifier</Button>
        {location.is_active && <Button type="button" variant="secondary"
          onClick={() => setPendingDeactivation({ type: "location", record: location })}>Désactiver</Button>}
      </div>
    ),
  });

  return (
    <div className="page-stack">
      <header id="stock" className="page-heading" aria-labelledby="stock-heading">
        <p className="eyebrow">Stock · gestion et consultation</p>
        <h2 id="stock-heading">État du stock</h2>
        <p className="page-lede">
          Gérez les référentiels produit, entrepôt et emplacement. Les mouvements restent append-only; l’API contrôle les soldes et la concurrence.
        </p>
      </header>

      {!canReadStock && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder stock:read pour consulter les entrepôts, emplacements, catalogue et mouvements.
        </AlertMessage>
      )}

      {canReadStock && (
        <>
          {notice && <AlertMessage title="Modification enregistrée">{notice}</AlertMessage>}
          {mutationError && <AlertMessage title="Action impossible" requestId={mutationError.requestId}>{mutationError.message}</AlertMessage>}
          {masterForm && <StockMasterForm
            api={api}
            type={masterForm.type}
            record={masterForm.record}
            warehouses={activeWarehouses}
            onCancel={() => setMasterForm(null)}
            onSaved={(_record, message) => {
              setMasterForm(null); setNotice(message); setRefreshKey((key) => key + 1);
            }}
          />}
          {pendingDeactivation && <aside className="confirmation-panel" aria-labelledby="stock-deactivate-title">
            <h3 id="stock-deactivate-title">Désactiver {pendingDeactivation.record.name || pendingDeactivation.record.sku} ?</h3>
            <p>Cette action conserve l’historique. L’API refusera la désactivation si des soldes positifs ou des emplacements actifs subsistent.</p>
            <div className="form-actions">
              <Button type="button" onClick={deactivateMaster}>Confirmer la désactivation</Button>
              <Button type="button" variant="secondary" onClick={() => setPendingDeactivation(null)}>Annuler</Button>
            </div>
          </aside>}
          <section className="section-stack" aria-labelledby="stock-products-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">01 · Catalogue</p>
                <h3 id="stock-products-title">Produits</h3>
              </div>
              <span>{productPageData?.totalItems ?? "—"} produit(s)</span>
              {canCreateStock && <Button type="button" onClick={() => openMasterForm("product")}>Nouveau produit</Button>}
            </div>

            <form className="stock-filter-row" onSubmit={searchProducts}>
              <label className="field" htmlFor="stock-product-search">
                Rechercher un SKU ou un nom
                <input
                  id="stock-product-search"
                  type="search"
                  value={productSearchInput}
                  onChange={(event) => setProductSearchInput(event.target.value)}
                  maxLength={100}
                />
              </label>
              <Button type="submit" disabled={productsLoading}>Rechercher</Button>
            </form>

            {productsError && (
              <AlertMessage title="Catalogue indisponible" requestId={productsError.requestId}>
                {productsError.message}
              </AlertMessage>
            )}
            {productsLoading && <p className="loading-note" role="status">Chargement des produits…</p>}
            {!productsLoading && productPageData && (
              <>
                <DataTable
                  caption="Catalogue des produits en stock"
                  columns={productColumns}
                  rows={productPageData.items}
                  rowKey={(product) => product.id}
                  emptyTitle="Aucun produit à afficher"
                  emptyDescription="Les produits correspondant à la recherche apparaîtront ici."
                />
                <PaginationControls
                  page={productPageData.page}
                  totalPages={productPageData.totalPages}
                  onChange={setProductPage}
                  disabled={productsLoading || movementsLoading}
                />
              </>
            )}
          </section>

          {selectedProduct && (
            <SurfaceCard title={`Solde global · ${selectedProduct.name}`}>
              <p className="field-hint">
                {selectedProduct.sku} · unité : {selectedProduct.unit}
              </p>
              {balanceLoading && <p className="loading-note" role="status">Chargement du solde…</p>}
              {balanceError && (
                <AlertMessage title="Solde indisponible" requestId={balanceError.requestId}>
                  {balanceError.message}
                </AlertMessage>
              )}
              {balance && (
                <output className="stock-balance" aria-label="Solde global du produit">
                  <strong>{balance.balance}</strong> {selectedProduct.unit}
                </output>
              )}
            </SurfaceCard>
          )}

          <section className="section-stack" aria-labelledby="stock-warehouses-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">02 · Entrepôts</p>
                <h3 id="stock-warehouses-title">Entrepôts</h3>
              </div>
              <span>{warehousePageData?.totalItems ?? "—"} entrepôt(s)</span>
              {canCreateStock && <Button type="button" onClick={() => openMasterForm("warehouse")}>Nouvel entrepôt</Button>}
            </div>
            <label className="field stock-operation-filter" htmlFor="stock-warehouse-activity">
              État des entrepôts
              <select
                id="stock-warehouse-activity"
                value={warehouseActivity}
                onChange={(event) => {
                  setWarehouseActivity(event.target.value);
                  setWarehousePage(1);
                }}
              >
                <option value="">Tous</option>
                <option value="true">Actifs</option>
                <option value="false">Inactifs</option>
              </select>
            </label>

            {warehousesError && (
              <AlertMessage title="Entrepôts indisponibles" requestId={warehousesError.requestId}>
                {warehousesError.message}
              </AlertMessage>
            )}
            {warehousesLoading && <p className="loading-note" role="status">Chargement des entrepôts…</p>}
            {!warehousesLoading && warehousePageData && (
              <>
                <DataTable
                  caption="Entrepôts du stock"
                  columns={warehouseColumns}
                  rows={warehousePageData.items}
                  rowKey={(warehouse) => warehouse.id}
                  emptyTitle="Aucun entrepôt à afficher"
                  emptyDescription="Les entrepôts correspondant au filtre apparaîtront ici."
                />
                <PaginationControls
                  page={warehousePageData.page}
                  totalPages={warehousePageData.totalPages}
                  onChange={setWarehousePage}
                  disabled={warehousesLoading}
                />
              </>
            )}
          </section>

          <section className="section-stack" aria-labelledby="stock-locations-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">03 · Emplacements</p>
                <h3 id="stock-locations-title">Emplacements</h3>
              </div>
              <span>{locationPageData?.totalItems ?? "—"} emplacement(s)</span>
              {canCreateStock && <Button type="button" onClick={() => openMasterForm("location")}>Nouvel emplacement</Button>}
            </div>
            <label className="field stock-operation-filter" htmlFor="stock-location-activity">
              État des emplacements
              <select
                id="stock-location-activity"
                value={locationActivity}
                onChange={(event) => {
                  setLocationActivity(event.target.value);
                  setLocationPage(1);
                }}
              >
                <option value="">Tous</option>
                <option value="true">Actifs</option>
                <option value="false">Inactifs</option>
              </select>
            </label>

            {locationsError && (
              <AlertMessage title="Emplacements indisponibles" requestId={locationsError.requestId}>
                {locationsError.message}
              </AlertMessage>
            )}
            {locationsLoading && <p className="loading-note" role="status">Chargement des emplacements…</p>}
            {!locationsLoading && locationPageData && (
              <>
                <DataTable
                  caption="Emplacements du stock"
                  columns={locationColumns}
                  rows={locationPageData.items}
                  rowKey={(location) => location.id}
                  emptyTitle="Aucun emplacement à afficher"
                  emptyDescription="Les emplacements correspondant au filtre apparaîtront ici."
                />
                <PaginationControls
                  page={locationPageData.page}
                  totalPages={locationPageData.totalPages}
                  onChange={setLocationPage}
                  disabled={locationsLoading}
                />
              </>
            )}
          </section>

          <section className="section-stack" aria-labelledby="stock-movements-title">
            {canCreateStock && <StockMovementForm onSaved={() => {
              setNotice("Mouvement de stock enregistré.");
              setMovementPage(1);
              setRefreshKey((key) => key + 1);
            }} />}
            <div className="section-heading">
              <div>
                <p className="eyebrow">04 · Journal append-only</p>
                <h3 id="stock-movements-title">Mouvements de stock</h3>
              </div>
              <label className="field stock-operation-filter" htmlFor="stock-movement-operation">
                Sens
                <select
                  id="stock-movement-operation"
                  value={movementOperation}
                  onChange={(event) => {
                    setMovementOperation(event.target.value);
                    setMovementPage(1);
                  }}
                >
                  <option value="">Tous</option>
                  <option value="IN">Entrées</option>
                  <option value="OUT">Sorties</option>
                </select>
              </label>
            </div>

            {movementsError && (
              <AlertMessage title="Journal indisponible" requestId={movementsError.requestId}>
                {movementsError.message}
              </AlertMessage>
            )}
            {movementsLoading && <p className="loading-note" role="status">Chargement des mouvements…</p>}
            {!movementsLoading && movementPageData && (
              <>
                <DataTable
                  caption="Journal des mouvements de stock"
                  columns={movementColumns}
                  rows={movementPageData.items}
                  rowKey={(movement) => movement.id}
                  emptyTitle="Aucun mouvement à afficher"
                  emptyDescription="Les mouvements correspondant au filtre apparaîtront ici."
                />
                <PaginationControls
                  page={movementPageData.page}
                  totalPages={movementPageData.totalPages}
                  onChange={setMovementPage}
                  disabled={movementsLoading}
                />
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
