<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# SIGASP V2 - Structure des 18 Modules - Résumé Exécutif

## État Final Souhaité

SIGASP évolue d'un ERP simple (8 modules) vers un **système complet de supply chain** (18 modules) avec :
- ✅ Multi-dépôts et localisation granulaire du stock
- ✅ Chaîne d'approvisionnement complète (demande → offre → BC → réception)
- ✅ Pilotage financier (budgets, paiements avancés)
- ✅ Alertes intelligentes et traçabilité documentaire
- ✅ Paramétrage centralisé sans redémarrage

---

## Architecture Globale

```
┌─────────────────────────────────────────────────────┐
│                 SIGASP V2 (18 MODULES)              │
├─────────────────────────────────────────────────────┤
│                                                       │
│  COUCHE 1 : FONDATIONS (Auth + Config)              │
│  ├─ 1. Authentification (JWT, login/signup)        │
│  ├─ 2. Gestion Utilisateurs (RBAC, profils)        │
│  └─ 3. Paramétrage (Config système central)         │
│                                                       │
│  COUCHE 2 : MAÎTRISE DE DONNÉES (MDM)               │
│  ├─ 4. Produits (Catalogue)                         │
│  ├─ 5. Entrepôts (Multi-dépôts + locations)         │ ← Phase 5.1 ✅
│  └─ 16. Gestion Fournisseurs Avancée                │
│                                                       │
│  COUCHE 3 : CHAÎNE D'APPROVISIONNEMENT               │
│  ├─ 6. Demandes d'Achat (RFQ)                       │ ← Phase 5.2
│  ├─ 7. Analyse des Offres (Scoring)                 │ ← Phase 5.2
│  ├─ 8. Bons de Commande (from quotes)               │ ← Phase 5.2
│  ├─ 9. Réception (Delivery tracking)                │ ← Phase 5.2
│  ├─ 10. Gestion Stock (Stocks + Mouvements)         │ ✅ Existant
│  ├─ 11. Demande Stock Interne (Transferts)          │ ← Phase 5.1 ✅
│  ├─ 12. Transfert entre Dépôts (Multi-warehouse)    │ ← Phase 5.1 ✅
│  └─ 13. Élimination Stock (Scrap, donations)        │ ← Phase 5.1 ✅
│                                                       │
│  COUCHE 4 : FINANCES & VEILLE                        │
│  ├─ 14. Demande de Paiement (AP, factures)          │ ← Phase 5.3
│  ├─ 15. Budget (Prévisions + suivi)                 │ ← Phase 5.3
│  ├─ 17. Alertes Intelligentes (Rules engine)        │ ← Phase 5.4
│  └─ 18. Gestion Documentaire (DMS)                  │ ← Phase 5.4
│                                                       │
└─────────────────────────────────────────────────────┘
```

---

## Détail des Modules par Phase

### ✅ PHASE 5.1 - Entrepôts & Transferts COMPLÉTÉE

#### Architecture Backend
```
Nouveaux fichiers créés:
  src/modules/
    ├── warehouses/
    │   ├── repository.js (105 lignes)
    │   ├── service.js (108 lignes)
    │   └── routes.js (130 lignes)
    ├── internal-transfers/
    │   ├── repository.js (142 lignes)
    │   ├── service.js (120 lignes)
    │   └── routes.js (110 lignes)
    ├── warehouse-transfers/
    │   ├── repository.js (157 lignes)
    │   ├── service.js (130 lignes)
    │   └── routes.js (120 lignes)
    └── stock-disposal/
        ├── repository.js (145 lignes)
        ├── service.js (125 lignes)
        └── routes.js (125 lignes)

Total: 12 fichiers, ~1500 lignes de code métier
```

#### Tables de Données
```
Créées dans db/migrations/202604040001_...:

warehouses
  ├── id PK
  ├── name (UNIQUE)
  ├── location
  ├── is_active (boolean)
  └── timestamps

warehouse_locations
  ├── id PK
  ├── warehouse_id FK
  ├── ref (rayonnage ex: A1-001)
  ├── zone (colonne ex: COLD/DRY)
  ├── capacity (optionnel)
  └── UNIQUE(warehouse_id, ref)

stock_by_location (DÉNORMALISÉ pour perfs)
  ├── id PK
  ├── product_id FK
  ├── warehouse_id FK
  ├── location_id FK
  ├── qty INT
  └── timestamps

internal_transfers
  ├── id PK
  ├── warehouse_id FK (même dépôt)
  ├── from_location_id FK
  ├── to_location_id FK
  ├── reason TEXT
  ├── status ENUM [pending, completed, cancelled]
  └── timestamps

internal_transfer_items
  ├── transfer_id FK
  ├── product_id FK
  ├── qty_to_transfer

warehouse_transfers
  ├── id PK
  ├── from_warehouse_id FK
  ├── to_warehouse_id FK
  ├── status ENUM [pending, shipped, received, cancelled]
  ├── shipped_at TIMESTAMP
  ├── received_at TIMESTAMP
  └── timestamps

warehouse_transfer_items
  ├── transfer_id FK
  ├── product_id FK
  ├── qty_to_transfer

stock_disposal_requests
  ├── id PK
  ├── warehouse_id FK
  ├── disposal_type ENUM [scrap, donation, return_supplier, expired]
  ├── status ENUM [pending, approved, completed, rejected]
  ├── reason TEXT
  └── timestamps

stock_disposal_items
  ├── disposal_id FK
  ├── product_id FK
  ├── qty_to_dispose
  ├── notes
```

#### Endpoints REST (27)
```
Warehouses (7):
  GET    /warehouses
  POST   /warehouses
  GET    /warehouses/:id
  PUT    /warehouses/:id
  DELETE /warehouses/:id
  POST   /warehouses/:id/locations
  GET    /warehouses/:id/locations
  GET    /warehouses/:id/stock
  GET    /warehouses/product/:productId/compare

Internal Transfers (6):
  GET    /internal-transfers
  POST   /internal-transfers
  GET    /internal-transfers/:id
  PATCH  /internal-transfers/:id/execute
  PATCH  /internal-transfers/:id/cancel

Warehouse Transfers (6):
  GET    /warehouse-transfers
  POST   /warehouse-transfers
  GET    /warehouse-transfers/:id
  PATCH  /warehouse-transfers/:id/ship
  PATCH  /warehouse-transfers/:id/receive
  PATCH  /warehouse-transfers/:id/cancel

Stock Disposal (6):
  GET    /stock-disposal
  POST   /stock-disposal
  GET    /stock-disposal/:id
  PATCH  /stock-disposal/:id/approve
  PATCH  /stock-disposal/:id/execute
  PATCH  /stock-disposal/:id/reject
```

#### Permissions RBAC (16 nouvelles)
```
warehouses.view      (ADMIN, MANAGER, AGENT)
warehouses.create    (ADMIN, MANAGER)
warehouses.update    (ADMIN, MANAGER)
warehouses.delete    (ADMIN)

internal_transfers.view      (ADMIN, MANAGER, AGENT)
internal_transfers.create    (ADMIN, MANAGER, AGENT)
internal_transfers.approve   (ADMIN, MANAGER)
internal_transfers.cancel    (ADMIN, MANAGER, AGENT)

warehouse_transfers.view     (ADMIN, MANAGER, AGENT)
warehouse_transfers.create   (ADMIN, MANAGER)
warehouse_transfers.ship     (ADMIN, MANAGER)
warehouse_transfers.confirm_receipt (ADMIN, MANAGER)
warehouse_transfers.cancel   (ADMIN, MANAGER)

disposal.view      (ADMIN, MANAGER)
disposal.request   (ADMIN, MANAGER)
disposal.approve   (ADMIN, MANAGER)
disposal.execute   (ADMIN)
disposal.reject    (ADMIN, MANAGER)
```

#### Workflows Clés
```
1. TRANSFERT INTERNE
   pending ──→ completed (execute) ou cancelled

2. TRANSFERT INTER-DÉPÔTS
   pending ──→ shipped (décrémenter source)
            ──→ received (incrémenter destination)
            │  ou cancelled (si pending)
            
3. ÉLIMINATION STOCK
   pending ──→ approved (approbation)
            ──→ completed (exécution & décrément)
            │  ou rejected (avec raison)
```

#### Sync Offline
Toutes les opérations tracées dans `sync_queue` pour replay local:
```javascript
{
  table_name: 'warehouse_transfers',
  operation: 'UPDATE',
  payload: { id, status, shipped_at, received_at },
  created_by: userId,
  operation_id: 'uuid-dedup',
  created_at: timestamp
}
```

---

### ⬜ PHASE 5.2 - Chaîne d'Achats (À démarrer Semaine 3)

**Modules :** Purchase Requests (6) → Quote Analysis (7) → Purchases (8 extend) → Receivings (9)

```
Workflow:
1. AGENT crée demande d'achat
   POST /purchase-requests {products: [...], qty: [...]}
   
2. MANAGER approuve
   PATCH /purchase-requests/:id/approve
   
3. Fournisseurs soumettent offres
   POST /quotes {request_id, supplier_id, items: [...]}
   
4. MANAGER compare et attribue
   PATCH /quotes/:id/award  ──→ CREATE Purchase automatique
   
5. Réception partielle ou complète
   POST /receivings {purchase_id, items: [{qty_received, condition}]}
   
6. Stock mis à jour
   POST /stock/entries (via receivings.service)
```

**Tables :**
+ purchase_requests + purchase_request_items
+ quotes + quote_items
+ ALTER purchases (ajouter quote_id, warehouse_id_receipt)
+ receivings + receiving_items

---

### ⬜ PHASE 5.3 - Finances (À démarrer Semaine 6)

**Modules :** Payment Requests (14 extend) + Budgets (15)

```
Workflow:
1. ADMIN crée budget annuel par dép
   POST /budgets { year, department_id, amount_allocated }
   
2. MANAGER suit engagement
   GET /budgets/:id/spending  ──→ { spent_ytd, forecast, % }
   
3. À chaque achat: montant déduit
   purchase.amount → budget.spent_ytd ↓
   
4. Alerte si > 80%
   ALERT: "Budget 80% consumed"
```

---

### ⬜ PHASE 5.4 - Intelligence (À démarrer Semaine 8)

**Modules :** Alerts (17) + Documents (18)

```
Alertes intelligentes:
  - Stock faible (qty < reorder_point)
  - Budget dépassé
  - Délai livraison + X jours
  
Documents (DMS):
  - Upload BC, factures, SDS
  - Recherche par type/fournisseur
  - Versioning automatique
```

---

### ⬜ PHASE 5.5 - Paramétrage (À démarrer Semaine 10)

**Module :** Settings (3)

```
Configuration centrale:
  - Devises
  - Seuils stocks (min, reorder)
  - Délais paiement défaut
  - Paramètres alertes
```

---

## Integration dans app.js

```javascript
// src/app.js

// 1. Charger les middlewares d'authentification
fastify.register(authPlugin, { ... });

// 2. Charger tous les modules Phase 5.1
fastify.register(registerWarehouseRoutes, {
  warehouseService: new WarehouseService(...),
  rbac: fastify.rbac
});

fastify.register(registerInternalTransferRoutes, {
  internalTransferService: new InternalTransferService(...),
  rbac: fastify.rbac
});

fastify.register(registerWarehouseTransferRoutes, {
  warehouseTransferService: new WarehouseTransferService(...),
  rbac: fastify.rbac
});

fastify.register(registerStockDisposalRoutes, {
  stockDisposalService: new StockDisposalService(...),
  rbac: fastify.rbac
});

// 3. Les routes existantes restent inchangées
// - auth, products, stock, suppliers, purchases, payments, sync, dashboard

fastify.listen({ port: 3000 });
```

---

## Fichiers Documentation Créés

| Fichier | Contenu |
|---------|---------|
| `docs/MODULES_STRUCTURE.md` | Structure complète 18 modules, dépendances, schéma DB |
| `docs/RBAC_MATRIX.md` | Matrice permissions ADMIN/MANAGER/AGENT par module |
| `docs/DEPLOYMENT_PLAN.md` | Plan phéné, jalons, critères d'acceptation |
| `docs/MODULE_TRACKER.md` | Suivi statut backend/DB/frontend/tests/par phase |
| `docs/DECISIONS.md` | 3 nouvelles décisions Phase 5.1 (warehouses, multi-phase, RBAC) |

---

## Prochaines Étapes Immédiates

### Avant Phase 5.2 (Semaine 3)

1. **Frontend Phase 5.1** (Semaine 2)
   - [ ] Créer WarehousesPage.jsx
   - [ ] Créer InternalTransfersPage.jsx
   - [ ] Créer WarehouseTransfersPage.jsx
   - [ ] Créer StockDisposalPage.jsx
   - [ ] Tests E2E Playwright pour chaque page

2. **Tests d'Intégration Phase 5.1**
   - [ ] Tests transferts internes (pending → completed)
   - [ ] Tests transferts inter-dépôts (pending → shipped → received)
   - [ ] Tests élimination (pending → approved → completed)
   - [ ] Erreurs (stock insuffisant, permissions)

3. **Validation DB Local**
   - [ ] Demarrer PostgreSQL
   - [ ] `npm run db:init`
   - [ ] Vérifier tables créées
   - [ ] Seed données initiales (2 dépôts + produits)

4. **Documentation RBAC**
   - [ ] Créer guide d'assignation des permissions
   - [ ] Documenter accès pour chaque rôle
   - [ ] Tests permission par endpoint

### Parallèle : Préparer Phase 5.2

- [ ] Design datamodel Purchase Requests + Quotes
- [ ] Planifier intégration avec phase 5.1 (warehouse_id dans BC)
- [ ] Préparer script seed offres de test

---

## Checklist avant MVP V2

- [ ] Phase 5.1 backend ✅ (COMPLET)
  - [x] 4 modules structurés
  - [x] 27 endpoints REST
  - [x] 1 migration complète
  - [ ] Frontend pages
  - [ ] Tests intégration

- [ ] Phase 5.2 backend (START)
  - [ ] 4 modules
  - [ ] ~20 endpoints
  - [ ] 1 migration
  - [ ] Frontend pages
  - [ ] Tests intégration

- [ ] Phase 5.3 backend (PREP)
- [ ] Phase 5.4 backend (PREP)
- [ ] Phase 5.5 backend (PREP)

**Deadline MVP V2 :** fin semaine 10

---

## Stats Projet

| Métrique | Valeur |
|----------|--------|
| Modules initiaux | 8 |
| Modules finaux | 18 |
| Nouv. tables DB | 15 |
| Nouv. endpoints REST | ~80 |
| Nouv. permissions | ~120 |
| Nouv. pages React | 15+ |
| Loc code backend | ~4500 |
| Loc migrations | ~250 |
| Lignes docs | ~8000+ |
| Durée dev estimée | 10-12 semaines |

---

## Questions Fréquentes

**Q: Les modules existants vont-ils être impactés ?**
A: Minimalement. Extensions à `products`, `stock`, `suppliers` seulement. API backwards compatible.

**Q: Faut-il une migration pour chaque phase ?**
A: Oui. Chaque phase = 1 migration Knex (versionée).

**Q: Qui approuve les budgets ?**
A: ADMIN crée, MANAGER approuve. AGENT consulte uniquement.

**Q: Comment les alertes se déclenchent ?**
A: rules engine + cron job en tâche background.

**Q: Les documents sont-ils versionés ?**
A: V1 : non. V2.5 si besoin.

---

