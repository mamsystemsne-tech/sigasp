<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Structure des 18 Modules SIGASP - Version Finale

## Synthèse

SIGASP version finale intègre **18 modules** organisés en **3 couches** : Authentification & Paramétrage | Logistique & Achats | Finances & Alertes.

---

## Carte des Modules

### Couche 1 : Authentification & Configuration (2 modules)

| # | Module | État | Description | Backend | Frontend |
|----|--------|------|-------------|---------|----------|
| 1 | **Authentification** | ✅ Existant | JWT, connexion, inscription | `src/modules/auth` | LoginPage |
| 3 | **Paramétrage** | 🆕 À créer | Réglages système, compétences | `src/modules/settings` | SettingsPage |

### Couche 2 : Maîtrise de Données (3 modules)

| # | Module | État | Description | Backend | Frontend |
|----|--------|------|-------------|---------|----------|
| 2 | **Gestion Utilisateurs** | ⚠️ Partiel | CRUD, rôles, permissions | Extension `auth` | UsersPage |
| 4 | **Produits** | ✅ Existant | Catalogue, codes, références | `src/modules/products` | ProductsPage |
| 16 | **Gestion Fournisseurs Avancée** | 🔄 Extension | Évaluation, contrats, historique | Extension `suppliers` | SuppliersPage enrichi |

### Couche 3 : Chaîne d'Approvisionnement (8 modules)

| # | Module | État | Description | Backend | Frontend |
|----|--------|------|-------------|---------|----------|
| 5 | **Entrepôts** | 🆕 À créer | Multi-dépôts, localisation | `src/modules/warehouses` | WarehousesPage |
| 6 | **Demandes d'Achat** | 🆕 À créer | Requête de devis fournisseurs | `src/modules/purchase-requests` | PurchaseRequestsPage |
| 7 | **Analyse des Offres** | 🆕 À créer | Comparaison, scoring offres | `src/modules/quote-analysis` | QuoteAnalysisPage |
| 8 | **Bons de Commande** | 🔄 Extension | Import depuis offres, traçabilité | Extension `purchases` | PurchasesPage enrichi |
| 9 | **Réception** | 🔄 Extension | Suivi colis, contrôle qualité | Extension `purchases` → `receivings` | ReceivingsPage |
| 10 | **Gestion Stock** | ✅ Existant | Entrées/sorties, calcul dynamique | `src/modules/stock` | StockPage |
| 11 | **Demande Stock Interne** | 🆕 À créer | Transferts/réservations inter-services | `src/modules/internal-transfers` | InternalTransfersPage |
| 12 | **Transfert entre Dépôts** | 🆕 À créer | Mouvements multi-entrepôts | `src/modules/warehouse-transfers` | WarehouseTransfersPage |
| 13 | **Élimination Stock** | 🆕 À créer | Rebuts, destruction, sortie définitive | `src/modules/stock-disposal` | StockDisposalPage |

### Couche 4 : Finances & Veille (5 modules)

| # | Module | État | Description | Backend | Frontend |
|----|--------|------|-------------|---------|----------|
| 14 | **Demande de Paiement** | 🔄 Extension | AP, factures fournisseurs, rapprochement | Extension `payments` | PaymentRequestsPage |
| 15 | **Budget** | 🆕 À créer | Prévisions, suivi engagement | `src/modules/budgets` | BudgetsPage |
| 17 | **Alertes Intelligentes** | 🔄 En cours | Règles, notifications système | `src/modules/alerts` | AlertsPage |
| 18 | **Gestion Documentaire** | 🔄 En cours | Upload, indexation, recherche | `src/modules/documents` | DocumentsPage |

---

## Regroupement par Phase d'Implémentation

### Phase 5.1 : Stabilisation Entrepôts (Dépôts + Mouvements)
**Modules à ajouter :** 5, 11, 12, 13
**Impact :** Permet les mouvements multi-locaux
**Dépendances :** Stock, Produits
**Durée estimée :** 2 sprints

```
warehouses/
├── repository.js         (CRUD dépôts)
├── service.js
├── routes.js             (GET /warehouses, POST, PUT, DELETE)
└── ...
```

### Phase 5.2 : Chaîne d'Achats (Demandes → Offres → Commandes)
**Modules à ajouter :** 6, 7, 8 (extension), 9 (extension)
**Impact :** Structuration complète des achats
**Dépendances :** Produits, Fournisseurs
**Durée estimée :** 2-3 sprints

```
purchase-requests/       (Nouveau - demandes fournisseurs)
quote-analysis/          (Nouveau - comparaison offres)
purchases/               (Extension - BC + Réception)
  ├── receivings.js      (Nouveau - suivi réception)
  └── ...
```

### Phase 5.3 : Finances Avancées (Budget + Paiements)
**Modules à ajouter :** 14 (extension), 15
**Impact :** Pilotage budgétaire avancé
**Dépendances :** Purchases, Payments
**Durée estimée :** 1-2 sprints

```
budgets/                 (Nouveau - prévisions budget)
payments/                (Extension - AP avancée)
```

### Phase 5.4 : Intelligence & Documentation (Alertes + Docs)
**Modules à ajouter :** 17, 18
**Impact :** Traçabilité complète et alerting
**Dépendances :** Tous les modules (alertes agnostiques) | Tous (docs partagés)
**Durée estimée :** 1-2 sprints

```
alerts/                  (Nouveau - règles intelligentes)
documents/               (Nouveau - gestion en DMS)
```

> Statut actuel : backend et frontend partiels déjà en cours d’implémentation, avec accès RBAC et CRUD améliorés.


### Phase 5.5 : Configuration Globale (Paramétrage)
**Modules à ajouter :** 3
**Impact :** Centralise les réglages système
**Dépendances :** Aucune
**Durée estimée :** 0.5 sprint

```
settings/                (Nouveau - configuration centrale)
```

---

## Dépendances Critiques

```
Authentification ──────┬─→ Gestion Utilisateurs
                       │
                       ├─→ Paramétrage
                       │
                       └─→ [Tous les modules - RBAC]

Produits ──────────────┬─→ Entrepôts (stock par dépôt)
                       │
                       ├─→ Demandes d'Achat
                       │
                       ├─→ Gestion Stock
                       │
                       └─→ Élimination Stock

Fournisseurs ──────────┬─→ Demandes d'Achat
                       │
                       └─→ Gestion Fournisseurs Avancée

Demandes d'Achat ──────→ Analyse des Offres
                         ↓
Bons de Commande ──────→ Réception
                         ↓
Gestion Stock (+ Entrepôts) ← Réception + Transferts + Élimination

Bons de Commande ──────→ Demande de Paiement
                         ↓
Budget ────────────────→ [Planification]

Gestion Stock ──────────→ Alertes Intelligentes
Budgets ───────────────→ Alertes Intelligentes
Paiements ─────────────→ Alertes Intelligentes

[Tous les modules] ────→ Gestion Documentaire
```

---

## Schéma de Données - Nouvelles Tables

### Entrepôts & Mouvements

```sql
-- Dépôts / Emplacements
warehouses (id, name, location, is_active)
warehouse_locations (id, warehouse_id, ref, zone, capacity)  -- rayonnages

-- Transferts internes
internal_transfers (id, from_location, to_location, status, reason)
internal_transfer_items (id, transfer_id, product_id, qty)

-- Transferts inter-dépôts
warehouse_transfers (id, from_warehouse_id, to_warehouse_id, status, created_by)
warehouse_transfer_items (id, transfer_id, product_id, qty)

-- Inventory re-located (denorm)
stock_by_location (product_id, warehouse_id, location_id, qty)
```

### Chaîne d'Achats

```sql
-- Demandes d'achat
purchase_requests (id, requester_id, status, priority, deadline)
purchase_request_items (id, request_id, product_id, qty, spec)

-- Analyses d'offres
quotes (id, request_id, supplier_id, total_price, lead_time)
quote_items (id, quote_id, product_id, unit_price, qty, delivery)

-- Bons de commande (existing + enrichis)
purchases (id, ..., quote_id, warehouse_id_receipt)

-- Réceptions
receivings (id, purchase_id, received_date, status)
receiving_items (id, receiving_id, purchase_item_id, qty_received, condition)
```

### Finances

```sql
-- Budgets
budgets (id, year, department_id, amount_allocated)
budget_lines (id, budget_id, category, amount)
budget_tracking (id, budget_id, spent_ytd, forecast)

-- Paiements avancés (AP)
payment_requests (id, purchase_id, invoice_num, amount, due_date, status)
payment_terms (id, payment_request_id, term_type, discount_pct)
```

### Alertes & Documents

```sql
-- Alertes
alert_rules (id, type, threshold, action, is_active)
alert_logs (id, rule_id, entity_type, entity_id, triggered_at, resolved_at)

-- Documents
documents (id, type, entity_type, entity_id, file_url, created_by)
document_tags (id, document_id, tag)
```

---

## RBAC - Permissions par Module

```
SETTINGS:
  settings.view
  settings.edit

WAREHOUSES:
  warehouses.view
  warehouses.create
  warehouses.update
  warehouses.delete

PURCHASE_REQUESTS:
  purchase_requests.view
  purchase_requests.create
  purchase_requests.approve

QUOTE_ANALYSIS:
  quotes.view
  quotes.compare
  quotes.award         (choisir un fournisseur)

PURCHASES (Extension):
  purchases.create_from_quote
  purchases.receivePartial
  purchases.receiveComplete

RECEIVINGS (Module dédié ou Extension):
  receivings.view
  receivings.create
  receivings.verify
  receivings.reject

INTERNAL_TRANSFERS:
  transfers.view
  transfers.create
  transfers.approve
  transfers.cancel

WAREHOUSE_TRANSFERS:
  warehouse_transfers.view
  warehouse_transfers.create
  warehouse_transfers.confirm_receipt

STOCK_DISPOSAL:
  disposal.view
  disposal.request
  disposal.approve
  disposal.execute

BUDGETS:
  budgets.view
  budgets.create
  budgets.edit
  budgets.track_spending

PAYMENT_REQUESTS:
  payment_requests.view
  payment_requests.create
  payment_requests.reconcile
  payment_requests.approve

ALERTS:
  alerts.view
  alerts.configure
  alerts.acknowledge

DOCUMENTS:
  documents.view
  documents.upload
  documents.share
  documents.delete
```

---

## Design Pattern - Chaque Module Nouveau

Chaque module NEW suit le pattern :

```
src/modules/[module-name]/
├── repository.js        # Accès DB
├── service.js           # Logique métier
├── routes.js            # API REST
├── validation.js        # Schémas Zod (optional)
└── permissions.js       # Gardes RBAC (optional)
```

**Exemple : purchase-requests**

```javascript
// routes.js
router.get('/purchase-requests', guardPermission('purchase_requests.view'))
router.post('/purchase-requests', guardPermission('purchase_requests.create'))
router.put('/purchase-requests/:id', guardPermission('purchase_requests.update'))

// service.js
async createRequest(data) {
  // Validation, logique métier
  const req = await repository.insert({...})
  // Audit trail → sync_outbox
}

// repository.js
async find(filters) { /* Knex query */ }
```

---

## Frontend - Pages à Créer/Enrichir

**Nouvelles pages :**
- `SettingsPage.jsx` (paramétrage)
- `WarehousesPage.jsx`, `WarehouseTransfersPage.jsx`, `InternalTransfersPage.jsx`, `StockDisposalPage.jsx`
- `PurchaseRequestsPage.jsx`, `QuoteAnalysisPage.jsx`, `ReceivingsPage.jsx`
- `BudgetsPage.jsx`, `PaymentRequestsPage.jsx`
- `AlertsPage.jsx`, `DocumentsPage.jsx`

**Pages enrichies :**
- `ProductsPage.jsx` → ajout warehouse_id
- `PurchasesPage.jsx` → intégration réception
- `SuppliersPage.jsx` → historique, évaluation

---

## Impacts Transversaux

| Zone | Impact | Détail |
|------|--------|--------|
| **Schema DB** | +10-12 nouvelles tables | Migrations Knex à ajouter |
| **API Routes** | +80-100 nouveaux endpoints | Respecter REST + RBAC |
| **Tests** | +50-70 tests d'intégration | Couvrir les flows critiques |
| **Frontend** | +15-20 pages/composants | Cohérence TailwindCSS |
| **Sync Offline** | Adapté | `sync_queue` couvre tous les modules |
| **RBAC** | +30-40 permissions | Répartir Admin / Manager / Agent |
| **Documentation** | +15-20 docs | Mise à jour DECISIONS.md |

---

## Prochaines Étapes

1. ✅ Valider cette structure avec l'équipe
2. ⬜ Créer migration Knex pour Phase 5.1 (Entrepôts)
3. ⬜ Scaffolder les nouveaux modules backend (routes, services, repositories)
4. ⬜ Ajouter les pages React correspondantes
5. ⬜ Étendre les tests d'intégration
6. ⬜ Mettre à jour DECISIONS.md avec les nouvelles décisions architecture

