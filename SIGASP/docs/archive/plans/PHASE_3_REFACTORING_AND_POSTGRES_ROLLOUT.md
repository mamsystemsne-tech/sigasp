<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Phase 3 — Refactoring concret des modules dégradés et rollout PostgreSQL

## 1. Objectif

Ce document propose un **refactoring concret** des modules les plus fragiles du backend SIGASP, puis une **stratégie de migration PostgreSQL** et un **rollout progressif** vers la production.

Le périmètre ciblé est :

- `products`
- `purchases`
- `stock`
- `payments`
- `sync`
- nettoyage des modules orphelins et de la gouvernance API

---

## 2. Modules les plus dégradés et refactoring concret

### 2.1 Module `products`

#### Problèmes observés

- la logique de normalisation et de validation est dupliquée dans le service et le repository
- le repository écrit des sous-entités (`serviceCapabilities`, `channels`) en plusieurs requêtes sans transaction
- le `payload` est partiellement accepté et l’API mélange des champs historiques et ciblés
- la lecture liste/detail mélange agrégats métier et enrichissement de relation

#### Refactoring proposé

**Cible technique** : isoler une couche `domain` de validation et un `repository` plus prévisible.

#### Actions concrètes

1. **Introduire un `ProductAggregate` côté service**
   - créer un DTO normalisé `ProductWriteModel`
   - valider une seule fois avant persistance
   - transformer les champs vers un shape DB stable

2. **Découper le repository en opérations atomiques**
   - `createProduct`
   - `updateProduct`
   - `upsertProductMeta`
   - `replaceCapabilities`
   - `replaceChannels`

3. **Mettre les sous-entités sous transaction**
   - `create` et `update` doivent être exécutés dans une transaction unique

4. **Uniformiser les types retournés**
   - toujours retourner `currentStock`, `tenantId`, `organizationId`, `updatedAt`

5. **Ajouter des tests de contrat sur les payloads**
   - SKU valide
   - métadonnées JSON
   - `serviceCapabilities` et `channels`

#### Fichiers impactés

- `backend/src/modules/products/service.js`
- `backend/src/modules/products/repository.js`
- `backend/src/common/httpSchemas.js`

---

### 2.2 Module `purchases`

#### Problèmes observés

- création de commande et remplacement des lignes n’est pas transactionnel
- `receive` modifie `purchase_items` et crée des mouvements de stock dans plusieurs étapes
- le calcul du total dépend d’un champ calculé côté service, sans verrouillage strict
- l’API n’explicite pas le lifecycle métier (`PENDING`, `PARTIALLY_RECEIVED`, `RECEIVED`, `CANCELLED`)

#### Refactoring proposé

**Cible technique** : faire de `purchases` un module métier transactionnel avec état explicite.

#### Actions concrètes

1. **Créer un service métier dédié `purchaseWorkflow`**
   - validation des items
   - calcul du total
   - contrôle d’état
   - émission de stock movement

2. **Encapsuler `create`, `update`, `receive`, `cancel` dans une transaction unique**
   - `purchases` + `purchase_items` + `stock_entries`

3. **Ajouter un verrouillage cohérent sur les lignes reçues**
   - utiliser `SELECT ... FOR UPDATE` côté PostgreSQL pour les lignes reçues

4. **Normaliser les données de sortie**
   - `lineTotal`
   - `receivedQuantity`
   - `remainingQuantity`
   - `status`

5. **Ajouter un event/command interne pour le stock**
   - `purchase.received` -> création de mouvement stock

#### Fichiers impactés

- `backend/src/modules/purchases/service.js`
- `backend/src/modules/purchases/repository.js`
- `backend/src/modules/stock/repository.js`

---

### 2.3 Module `stock`

#### Problèmes observés

- le calcul du stock est basé sur un agrégat dynamique non verrouillé
- la logique de validation sortante est partielle
- la persistance ne possède pas de modèle d’inventaire durable
- il n’existe pas encore de table de “ledger” normalisée pour suivre l’état métier

#### Refactoring proposé

**Cible technique** : passer d’un modèle “entry log brut” à un **ledger métier stable**.

#### Actions concrètes

1. **Créer un `stock_ledger` normalisé**
   - `id`
   - `tenant_id`
   - `organization_id`
   - `product_id`
   - `warehouse_id`
   - `movement_type`
   - `quantity`
   - `reference_type`
   - `reference_id`
   - `reason`
   - `metadata`
   - `created_by`
   - `created_at`

2. **Remplacer le calcul ad hoc par une vue matérialisée ou un agrégat stock**
   - option minimale : vue `stock_balances`
   - option production : table `stock_balances` mise à jour par trigger

3. **Ajouter des contraintes métier**
   - `CHECK (quantity > 0)`
   - `CHECK (movement_type IN (...))`
   - `FOREIGN KEY` sur `warehouse_id`

4. **Introduire une méthode `reserve` / `release` pour les opérations futures**
   - utile pour les précommandes, réservations et transferts

5. **Rendre les écritures idempotentes**
   - `movement_id` unique par opération métier

#### Fichiers impactés

- `backend/src/modules/stock/service.js`
- `backend/src/modules/stock/repository.js`
- `backend/src/modules/purchases/service.js`

---

### 2.4 Module `payments`

#### Problèmes observés

- contrôle d’excès de paiement effectué dans le service, sans verrouillage transactionnel
- le modèle ne différencie pas clairement paiement `PENDING` vs `COMPLETED`
- absence de table de journalisation métier pour les paiements

#### Refactoring proposé

**Cible technique** : créer un modèle de paiement proche d’un **ledger de règlement**.

#### Actions concrètes

1. **Introduire un modèle de statut explicite**
   - `PENDING`
   - `COMPLETED`
   - `CANCELLED`
   - `REFUNDED`

2. **Mettre le contrôle de plafonnement dans une transaction**
   - verrouiller `purchases` et `payments` sur la même transaction

3. **Ajouter une table `payment_events` ou `payment_ledger`**
   - utile pour le BI et la traçabilité

4. **Ajouter un calcul `remaining_amount`**
   - calculé côté DB ou service pour les interfaces

#### Fichiers impactés

- `backend/src/modules/payments/service.js`
- `backend/src/modules/payments/repository.js`

---

### 2.5 Module `sync`

#### Problèmes observés

- `last-write-wins` trop simple
- pas de table de conflits dédiée
- pas de retry/backoff explicite
- pas de mécanisme de `device registry`
- pas de “sync envelope” versionné

#### Refactoring proposé

**Cible technique** : transformer `sync` en **pipeline de reconciliation métier**.

#### Actions concrètes

1. **Créer un envelope de sync versionné**
   - `sync_batch_id`
   - `device_id`
   - `client_version`
   - `payload_hash`
   - `status`

2. **Créer `sync_conflicts`**
   - `id`
   - `tenant_id`
   - `organization_id`
   - `operation_id`
   - `table_name`
   - `local_payload`
   - `server_payload`
   - `resolution`
   - `resolved_by`
   - `resolved_at`

3. **Ajouter un retry policy explicite**
   - `retry_count`
   - `next_retry_at`
   - `last_error`

4. **Stocker un `hash` du payload**
   - éviter les doublons et permettre l’idempotence forte

5. **Ajouter un `device_registry`**
   - `device_id`
   - `tenant_id`
   - `organization_id`
   - `platform`
   - `app_version`
   - `last_seen_at`
   - `last_sync_at`

#### Fichiers impactés

- `backend/src/modules/sync/service.js`
- `backend/src/modules/sync/repository.js`
- `backend/src/common/httpSchemas.js`

---

### 2.6 Nettoyage de modules orphelins

#### Modules concernés

- `warehouse-transfers`
- `internal-transfers`
- `stock-disposal`

#### Action recommandée

Choisir l’une des deux options suivantes :

1. **Réactiver et brancher proprement** si le métier est validé
2. **Supprimer/archiver** si non utilisé et non requis par le roadmap

La présence de modules non exposés augmente la dette technique et le coût de migration PostgreSQL.

---

## 3. Refactoring transversal recommandé

### 3.1 Normalisation des couches

Créer une structure commune :

- `schema` : validation enrichie
- `service` : règle métier
- `repository` : persistance
- `domain` : entités et invariants

### 3.2 Refonte du tenant context

Unifier le usage de :

- `tenant_id`
- `organization_id`

Le backend doit **toujours** injecter `tenant_id` et `organization_id` côté serveur, sans acceptation de valeurs client pour le scope tenant.

### 3.3 API governance

Ajouter :

- versionnage `/v1`
- OpenAPI généré par route
- contrats de réponse stables
- tests de contrat pour les endpoints critiques

---

## 4. Migrations PostgreSQL détaillées

Les migrations ci-dessous sont **préparées** pour être introduites dans `backend/db/migrations/`.

> Recommandation : adopter un suffixe de date cohérent, ex. `202606010001_...`.

### Migration 1 — contraintes, indexes et colonnes métier

**Nom proposé :** `202606010001_add_core_postgres_constraints_and_indexes.js`

#### Objectifs

- ajouter les index critiques
- ajouter des contraintes `CHECK`
- ajouter `warehouse_id` et `movement_id`
- sécuriser `sync_version`

#### SQL proposé

```sql
ALTER TABLE products
  ADD CONSTRAINT products_sku_tenant_unique UNIQUE (tenant_id, organization_id, sku);

ALTER TABLE products
  ADD CONSTRAINT products_sync_version_positive CHECK (sync_version >= 1);

ALTER TABLE purchases
  ADD CONSTRAINT purchases_reference_tenant_unique UNIQUE (tenant_id, organization_id, reference);

ALTER TABLE purchase_items
  ADD CONSTRAINT purchase_items_qty_positive CHECK (quantity > 0);

ALTER TABLE purchase_items
  ADD CONSTRAINT purchase_items_received_qty_nonneg CHECK (received_quantity >= 0);

ALTER TABLE payments
  ADD CONSTRAINT payments_amount_positive CHECK (amount > 0);

CREATE INDEX IF NOT EXISTS products_tenant_org_idx
  ON products (tenant_id, organization_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS purchases_tenant_org_status_idx
  ON purchases (tenant_id, organization_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS stock_entries_tenant_org_product_idx
  ON stock_entries (tenant_id, organization_id, product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS payments_tenant_org_purchase_idx
  ON payments (tenant_id, organization_id, purchase_id, created_at DESC);
```

#### Colonnes complémentaires proposées

```sql
ALTER TABLE stock_entries
  ADD COLUMN IF NOT EXISTS warehouse_id BIGINT NULL;

ALTER TABLE stock_entries
  ADD COLUMN IF NOT EXISTS movement_id UUID NULL;

ALTER TABLE stock_entries
  ADD CONSTRAINT stock_entries_movement_id_unique UNIQUE (movement_id)
  DEFERRABLE INITIALLY DEFERRED;
```

---

### Migration 2 — création du ledger stock et vue de stock

**Nom proposé :** `202606010002_add_stock_ledger.js`

#### Objectifs

- créer une table de ledger normalisée
- préparer la lecture stock via vue

#### SQL proposé

```sql
CREATE TABLE IF NOT EXISTS stock_ledger (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL,
  organization_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  warehouse_id BIGINT NULL REFERENCES warehouses(id) ON DELETE SET NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('IN', 'OUT', 'ADJUSTMENT', 'TRANSFER')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  reference_type TEXT NOT NULL,
  reference_id BIGINT NOT NULL,
  reason TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS stock_ledger_tenant_org_product_idx
  ON stock_ledger (tenant_id, organization_id, product_id, created_at DESC);
```

#### Vue de synthèse

```sql
CREATE OR REPLACE VIEW stock_balances AS
SELECT
  sl.tenant_id,
  sl.organization_id,
  sl.product_id,
  SUM(CASE WHEN sl.movement_type IN ('IN', 'TRANSFER') THEN sl.quantity ELSE 0 END)
  - SUM(CASE WHEN sl.movement_type IN ('OUT', 'TRANSFER') THEN sl.quantity ELSE 0 END) AS available_quantity
FROM stock_ledger sl
GROUP BY sl.tenant_id, sl.organization_id, sl.product_id;
```

> En phase 1, `stock_entries` reste compatible. En phase 2, le service écrit dans `stock_ledger`, puis `stock_entries` peut être désactivé en lecture.

---

### Migration 3 — création du ledger de paiements

**Nom proposé :** `202606010003_add_payment_ledger.js`

#### Objectifs

- tracer finement les paiements
- préparer le reporting financier

#### SQL proposé

```sql
CREATE TABLE IF NOT EXISTS payment_ledger (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL,
  organization_id BIGINT NOT NULL,
  purchase_id BIGINT NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  payment_id BIGINT NULL REFERENCES payments(id) ON DELETE SET NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED', 'REFUNDED')),
  method TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS payment_ledger_tenant_org_purchase_idx
  ON payment_ledger (tenant_id, organization_id, purchase_id, created_at DESC);
```

---

### Migration 4 — tables de sync et résolution de conflits

**Nom proposé :** `202606010004_add_sync_conflict_engine.js`

#### Objectifs

- ajouter un modèle robuste de synchronisation
- introduire la résolution des conflits et le tracking des devices

#### SQL proposé

```sql
CREATE TABLE IF NOT EXISTS device_registry (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL,
  organization_id BIGINT NOT NULL,
  platform TEXT NOT NULL,
  app_version TEXT NOT NULL,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_sync_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sync_batches (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL,
  organization_id BIGINT NOT NULL,
  device_id UUID NOT NULL REFERENCES device_registry(id) ON DELETE CASCADE,
  client_version TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'APPLIED', 'PARTIAL', 'FAILED')),
  retry_count INTEGER NOT NULL DEFAULT 0,
  next_retry_at TIMESTAMPTZ NULL,
  last_error TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sync_conflicts (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL,
  organization_id BIGINT NOT NULL,
  operation_id TEXT NOT NULL,
  table_name TEXT NOT NULL,
  local_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  server_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('OPEN', 'RESOLVED', 'IGNORED')),
  resolution TEXT NULL,
  resolved_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sync_conflicts_tenant_org_idx
  ON sync_conflicts (tenant_id, organization_id, status, created_at DESC);
```

---

### Migration 5 — vues et fonctions d’observabilité métier

**Nom proposé :** `202606010005_add_reporting_views.js`

#### Objectifs

- préparer le BI et les métriques métier

#### SQL proposé

```sql
CREATE OR REPLACE VIEW v_purchase_finance AS
SELECT
  p.id AS purchase_id,
  p.reference,
  p.status,
  p.total_amount,
  COALESCE(SUM(pay.amount), 0) AS paid_amount,
  (p.total_amount - COALESCE(SUM(pay.amount), 0)) AS remaining_amount
FROM purchases p
LEFT JOIN payments pay
  ON pay.purchase_id = p.id
GROUP BY p.id, p.reference, p.status, p.total_amount;

CREATE OR REPLACE VIEW v_stock_health AS
SELECT
  pr.id AS product_id,
  pr.sku,
  pr.name,
  COALESCE(sb.available_quantity, 0) AS available_quantity,
  pr.min_stock_level,
  CASE
    WHEN COALESCE(sb.available_quantity, 0) < pr.min_stock_level THEN 'LOW_STOCK'
    ELSE 'OK'
  END AS stock_status
FROM products pr
LEFT JOIN stock_balances sb
  ON sb.product_id = pr.id;
```

---

## 5. Stratégie de rollout

### 5.1 Préflight

Avant toute migration :

1. prendre un **backup logique et physique** de PostgreSQL
2. vérifier la version cible de PostgreSQL
3. vérifier l’état des rôles applicatifs et des permissions
4. vérifier que `tenant_id` est bien rempli sur les lignes existantes
5. préparer une **liste de tables à verrouiller** en production

### 5.2 Déploiement en 4 phases

#### Phase A — compatibilité et dual write

- conserver `stock_entries` comme source de vérité principale
- commencer à écrire en parallèle dans `stock_ledger`
- ne pas couper les lectures existantes
- activer les nouvelles colonnes et index en mode non bloquant

#### Phase B — bascule métier

- déplacer `stock` vers `stock_ledger`
- déplacer `payments` vers `payment_ledger`
- mettre `sync` sur `sync_batches` / `sync_conflicts`
- activer les nouvelles vues de lecture

#### Phase C — durcissement

- activer les `CHECK CONSTRAINTS`
- activer `FORCE ROW LEVEL SECURITY`
- valider les policies sur les routes critiques
- activer les alertes d’observabilité

#### Phase D — cleanup

- supprimer ou archiver les modules orphelins non utilisés
- supprimer les anciens chemins de lecture non recommandés
- publier la gouvernance API

### 5.3 Rollback

Le rollback doit être **précédemment planifié**.

- conserver les backups de migration
- garder les écritures vers `stock_entries` et `payments` compatibles pendant toute la phase
- rollback métier possible en repointant les lecteurs vers l’ancien schéma
- conserver la table `sync_conflicts` en lecture seule pendant la phase de rollback

---

## 6. Plan de tests et validation

### Tests de migration

- exécution sur base de staging PostgreSQL
- validation de toutes les clés étrangères
- test des contraintes `CHECK`
- test des index avec `EXPLAIN ANALYZE`

### Tests applicatifs

- `products` : création, update, duplicate SKU
- `purchases` : création, receive partielle, receive complète
- `stock` : sortie valide, sortie invalide, stock calculé
- `payments` : paiement valide, paiement excessif
- `sync` : applied, conflict, retry

### Tests d’observabilité

- latence p95 par route critique
- taux d’erreur 4xx / 5xx
- nombre de conflits sync
- nombre de retries
- taux d’échec de `refresh` token

---

## 7. Checklist de livraison

### Avant mise en production

- [ ] backup PostgreSQL validé
- [ ] migrations testées sur staging
- [ ] rollout en 4 phases planifié
- [ ] clés et secrets vérifiés
- [ ] observabilité active
- [ ] runbook de rollback prêt
- [ ] tests métier critiques passés

### Après mise en production

- [ ] dashboard de stock et paiements en place
- [ ] alerte sur taux de conflits sync
- [ ] alerte sur erreurs API critiques
- [ ] validation des `tenant_id` sur les lignes critiques

---

## 8. Recommandation finale

Le refactoring le plus rentable est de **stabiliser les modules métiers `products`, `purchases`, `stock`, `payments` et `sync` autour d’un modèle transactionnel, d’un `ledger` explicite et d’un format de sync versionné**.

La priorité est ensuite de **faire basculer PostgreSQL en source de vérité de production**, avec un rollout progressif, des migrations verrouillées et une observabilité métier dédiée.

Si vous le souhaitez, je peux maintenant passer à l’étape suivante :

1. convertir ce plan en **migrations Knex réelles** dans `backend/db/migrations/`
2. préparer un **runbook de déploiement** détaillé
3. proposer un **refactoring de code concret** fichier par fichier dans le backend
