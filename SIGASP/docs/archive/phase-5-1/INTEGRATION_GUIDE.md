<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Guide d'Intégration - Modules Phase 5.1 dans app.js

## Fichier de démarrage proposé : src/modules/index.js

Créer un fichier central pour initialiser tous les modules :

```javascript
// src/modules/index.js

const WarehouseRepository = require('./warehouses/repository');
const WarehouseService = require('./warehouses/service');
const registerWarehouseRoutes = require('./warehouses/routes');

const InternalTransferRepository = require('./internal-transfers/repository');
const InternalTransferService = require('./internal-transfers/service');
const registerInternalTransferRoutes = require('./internal-transfers/routes');

const WarehouseTransferRepository = require('./warehouse-transfers/repository');
const WarehouseTransferService = require('./warehouse-transfers/service');
const registerWarehouseTransferRoutes = require('./warehouse-transfers/routes');

const StockDisposalRepository = require('./stock-disposal/repository');
const StockDisposalService = require('./stock-disposal/service');
const registerStockDisposalRoutes = require('./stock-disposal/routes');

/**
 * Factory pour créer les instances de services pour Phase 5.1
 */
function createPhase51Services(db, syncQueue) {
  // Warehouses
  const warehouseRepository = new WarehouseRepository(db);
  const warehouseService = new WarehouseService(warehouseRepository, db, syncQueue);

  // Internal Transfers
  const internalTransferRepository = new InternalTransferRepository(db);
  const internalTransferService = new InternalTransferService(
    internalTransferRepository,
    db,
    syncQueue
  );

  // Warehouse Transfers
  const warehouseTransferRepository = new WarehouseTransferRepository(db);
  const warehouseTransferService = new WarehouseTransferService(
    warehouseTransferRepository,
    db,
    syncQueue
  );

  // Stock Disposal
  const stockDisposalRepository = new StockDisposalRepository(db);
  const stockDisposalService = new StockDisposalService(
    stockDisposalRepository,
    db,
    syncQueue
  );

  return {
    warehouseService,
    internalTransferService,
    warehouseTransferService,
    stockDisposalService,
  };
}

/**
 * Enregistrer tous les modules Phase 5.1
 */
async function registerPhase51Routes(fastify, services, rbac) {
  await fastify.register(registerWarehouseRoutes, {
    warehouseService: services.warehouseService,
    rbac,
  });

  await fastify.register(registerInternalTransferRoutes, {
    internalTransferService: services.internalTransferService,
    rbac,
  });

  await fastify.register(registerWarehouseTransferRoutes, {
    warehouseTransferService: services.warehouseTransferService,
    rbac,
  });

  await fastify.register(registerStockDisposalRoutes, {
    stockDisposalService: services.stockDisposalService,
    rbac,
  });
}

module.exports = {
  createPhase51Services,
  registerPhase51Routes,
};
```

---

## Intégration dans src/app.js

```javascript
// src/app.js

const Fastify = require('fastify');
const dbPlugin = require('./plugins/db');
const authPlugin = require('./plugins/auth');
const { createPhase51Services, registerPhase51Routes } = require('./modules');

// Modules existants
const registerAuthRoutes = require('./modules/auth/routes');
const registerProductRoutes = require('./modules/products/routes');
const registerStockRoutes = require('./modules/stock/routes');
const registerSupplierRoutes = require('./modules/suppliers/routes');
const registerPurchaseRoutes = require('./modules/purchases/routes');
const registerPaymentRoutes = require('./modules/payments/routes');
const registerSyncRoutes = require('./modules/sync/routes');
const registerDashboardRoutes = require('./modules/dashboard/routes');

// ... (imports services existants)

module.exports = async function build() {
  const fastify = Fastify({
    logger: true,
    requestTimeout: 30000,
  });

  // 1. Enregistrer les plugins de base
  await fastify.register(dbPlugin);
  await fastify.register(authPlugin);

  // 2. Récupérer la DB et la file de sync depuis les plugins
  const db = fastify.db;
  const syncQueue = fastify.syncQueue;
  const rbac = fastify.rbac;

  // 3. MODULES EXISTANTS - Créer les services
  const authService = new AuthService(authRepository, db, syncQueue);
  const productService = new ProductService(productRepository, db, syncQueue);
  const stockService = new StockService(stockRepository, db, syncQueue);
  const supplierService = new SupplierService(supplierRepository, db, syncQueue);
  const purchaseService = new PurchaseService(purchaseRepository, db, syncQueue);
  const paymentService = new PaymentService(paymentRepository, db, syncQueue);
  const syncService = new SyncService(syncRepository, db, syncQueue);
  const dashboardService = new DashboardService(db);

  // 4. PHASE 5.1 - Créer les services
  const phase51Services = createPhase51Services(db, syncQueue);

  // 5. Enregistrer les routes existantes
  await fastify.register(registerAuthRoutes, { authService, rbac });
  await fastify.register(registerProductRoutes, { productService, rbac });
  await fastify.register(registerStockRoutes, { stockService, rbac });
  await fastify.register(registerSupplierRoutes, { supplierService, rbac });
  await fastify.register(registerPurchaseRoutes, { purchaseService, rbac });
  await fastify.register(registerPaymentRoutes, { paymentService, rbac });
  await fastify.register(registerSyncRoutes, { syncService, rbac });
  await fastify.register(registerDashboardRoutes, { dashboardService, rbac });

  // 6. Enregistrer les routes PHASE 5.1
  await registerPhase51Routes(fastify, phase51Services, rbac);

  // 7. Health check endpoint
  fastify.get('/health', (request, reply) => {
    reply.code(200).send({
      success: true,
      message: 'SIGASP API is running',
      version: '2.0.0',
      modules: 18,
    });
  });

  return fastify;
};
```

---

## Migration Knex - Données Initiales

Créer un fichier seed pour les dépôts de démonstration :

```javascript
// db/seeds/002_phase51_warehouses.js

exports.seed = async function(knex) {
  // Supprimer les données existantes (optionnel)
  // await knex('warehouses').del();

  // Insérer les dépôts de test
  const warehouses = await knex('warehouses').insert([
    {
      name: 'Entrepôt Principal - Paris',
      location: '123 Rue de Rivoli, 75001 Paris',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Dépôt Secondaire - Lyon',
      location: '456 Quai Saint-Antoine, 69001 Lyon',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Centre de Distribution - Marseille',
      location: '789 Boulevard de la Canebière, 13001 Marseille',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);

  // Insérer les emplacements pour le premier dépôt
  const locations = await knex('warehouse_locations').insert([
    // Paris - Zone A (Produits frais)
    { warehouse_id: 1, ref: 'A1-001', zone: 'COLD', capacity: 100, created_at: new Date() },
    { warehouse_id: 1, ref: 'A1-002', zone: 'COLD', capacity: 100, created_at: new Date() },
    // Paris - Zone B (Produits secs)
    { warehouse_id: 1, ref: 'B1-001', zone: 'DRY', capacity: 200, created_at: new Date() },
    { warehouse_id: 1, ref: 'B1-002', zone: 'DRY', capacity: 200, created_at: new Date() },
    // Lyon - Zone C
    { warehouse_id: 2, ref: 'C1-001', zone: 'DRY', capacity: 150, created_at: new Date() },
    { warehouse_id: 2, ref: 'C1-002', zone: 'DRY', capacity: 150, created_at: new Date() },
  ]);

  console.log(`Seeded ${warehouses.length} warehouses and ${locations.length} locations`);
};
```

---

## Checklist Intégration

### Préparation

- [ ] Vérifier que les fichiers PHP 5.1 existent :
  - [ ] src/modules/warehouses/
  - [ ] src/modules/internal-transfers/
  - [ ] src/modules/warehouse-transfers/
  - [ ] src/modules/stock-disposal/

- [ ] Vérifier que la migration existe :
  - [ ] db/migrations/202604040001_add_warehouses_and_transfers.js

### Intégration Code

- [ ] Créer src/modules/index.js avec factory functions
- [ ] Mettre à jour src/app.js :
  - [ ] Importer services Phase 5.1
  - [ ] Créer instances services
  - [ ] Enregistrer routes Phase 5.1

### Base de Données

- [ ] `npm run db:init` (crée le schéma)
- [ ] `npm run db:migrate` (applique migrations)
- [ ] `npm run db:seed` (remplit données initiales)

### Vérification

- [ ] `npm start` → serveur démarre sans erreur
- [ ] `curl http://localhost:3000/health` → réponse 200
- [ ] `curl http://localhost:3000/warehouses` → liste dépôts (après login)

### Tests

- [ ] Tests unitaires services ✅ (déjà vérifiés)
- [ ] Tests intégration API (à créer)
- [ ] Tests E2E frontend (à créer)
- [ ] Tests permissions RBAC (à créer)

---

## Erreurs Courantes & Solutions

### "Module not found: WarehouseService"

**Cause :** Chemin d'import incorrect

**Solution :**
```javascript
// ❌ Mauvais
const WarehouseService = require('./warehouse-service');

// ✅ Bon
const WarehouseService = require('./warehouses/service');
```

---

### "Cannot read property 'db' of undefined"

**Cause :** db plugin non enregistré avant les services

**Solution :** Ordre dans app.js :
```javascript
// 1. D'abord les plugins
await fastify.register(dbPlugin);

// 2. Ensuite les services qui utilisent db
const db = fastify.db;
```

---

### "Migration pending or not found"

**Cause :** Migration pas dans le bon répertoire

**Solution :**
- Migration doit être dans `db/migrations/`
- Nommage : `YYYYMMDD0001_description.js`
- Checker `knexfile.js` pointant le bon dossier migrations

---

### "RBAC permission denied for warehouses.view"

**Cause :** Utilisateur n'a pas la permission

**Solution :**
```javascript
// Dans test, utiliser un user avec permissions
const admin = {
  id: 1,
  role: 'ADMIN',
  permissions: ['warehouses.view', 'warehouses.create'],
};
request.user = admin;
```

---

## Performance & Optimisations

### Indexes à Vérifier Après Migration

```sql
-- Stock searches
CREATE INDEX idx_stock_by_location_warehouse_qty 
  ON stock_by_location(warehouse_id, qty DESC);

-- Transfer lookups
CREATE INDEX idx_warehouse_transfers_status 
  ON warehouse_transfers(status, created_at DESC);

-- Disposal approvals
CREATE INDEX idx_disposal_requests_status 
  ON stock_disposal_requests(status, created_at DESC);
```

### Queries Optimales

```javascript
// ✅ Bon - avec index
const stock = await db('stock_by_location')
  .where({ warehouse_id: 1 })
  .andWhere('qty', '>', 0)
  .orderBy('product_id');

// ❌ Mauvais - full scan
const stock = await db('stock_by_location')
  .where('qty', '>', 0)
  .orderBy('product_id');
```

---

## Monitoring Post-Déploiement

### Logs à Surveiller

```
[INFO] 4 Phase 5.1 modules loaded
[INFO] 27 new REST endpoints registered
[INFO] Migration 202604040001 applied
[INFO] Stock dénormalization initialized
```

### Métriques

- Temps réponse GET /warehouses < 100ms
- Temps réponse POST /warehouse-transfers < 250ms
- Taille DB < 50MB
- sync_queue length < 1000

---

## Rollback Plan (Si Nécessaire)

1. Stop l'API
2. `npm run db:rollback` (reverse la migration)
3. Git revert Phase 5.1 commits
4. Redémarrer l'API
5. Alerter les utilisateurs

---

