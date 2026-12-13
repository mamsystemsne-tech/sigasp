# Fondations du domaine Stock

## Périmètre livré

Le domaine Stock fournit un catalogue de produits minimal, un registre
append-only de mouvements `IN` / `OUT`, des entrepôts/emplacements et le suivi
optionnel des lots.
Le `StockController` publie les routes produit, mouvement, solde, entrepôt et
emplacement sous `/api/v1/stock`; chaque route exige `stock:read` ou
`stock:create` via les guards Auth/RBAC globaux.

Les demandes de sortie restent hors de ce lot. Les transferts et le
Workflow sont décrits dans leurs [contrats de domaine](../../apps/api/src/modules/transfers/README.md)
et [contrat Workflow](../../apps/api/src/modules/workflow/README.md).

## Modèle PostgreSQL

- `products` : UUID, SKU unique par tenant, nom, unité, état, metadata JSONB,
  configuration lot/expiration et champs d'audit/version. La référence utilisateur composée
  `(tenant_id, created_by)` / `(tenant_id, updated_by)` empêche de lier le
  produit à un utilisateur d'un autre tenant.
- `stock_entries` : faits immuables avec produit, lot nullable pour les lignes
  historiques/non suivies, opération, quantité entière strictement positive,
  motif, référence, metadata et clé d'idempotence.
- `product_lots` : lots tenant-scoped et non supprimables, numérotés par
  produit, avec dates facultatives et rappel terminal. Chaque mouvement d'un
  produit lot-tracked doit référencer un lot actif et non expiré.
- Clés étrangères composites protègent l'association tenant-produit, tenant-lot
  et tenant-utilisateur. Les politiques RLS sont activées et forcées sur les
  tables tenant-scoped.
- Un déclencheur PostgreSQL refuse toute modification ou suppression de
  mouvement. Toute correction doit être un mouvement compensatoire.
- Les créations produit/entrepôt/emplacement/lot, rappels et mouvements
  écrivent leur événement dans `audit_logs` dans la même transaction
  tenant-scoped; une reprise idempotente ne crée pas un second événement.

Le solde est dérivé du registre (`IN - OUT`), pas stocké dans un compteur
mutable. Les produits ont un SKU sensible à la casse. Les codes entrepôt et
emplacement sont nettoyés et normalisés en majuscules par le service.

## Entrepôts, emplacements et compatibilité

Chaque tenant reçoit lors de la migration un entrepôt virtuel `LEGACY` et un
emplacement virtuel `UNALLOCATED`. Les nouveaux mouvements sans `locationId`
sont rattachés à cet emplacement. Les anciennes écritures dont
`stock_entries.location_id IS NULL` restent compatibles: elles sont incluses
dans le solde de l'emplacement virtuel et le solde sans emplacement reste le
solde global du produit. Un mouvement explicitement localisé ne modifie que le
solde de son emplacement.

`GET /api/v1/stock/products/:productId/balance` renvoie
`{ productId, locationId, balance }`, avec `lotId` facultatif. `locationId`
est `null` pour le solde global. La création d'un emplacement valide et
verrouille l'entrepôt actif dans la même transaction tenant-scoped.

## Dictionnaire initial

| Table | Colonne | Type | Règles |
|---|---|---|---|
| `products` | `id` | UUID | Clé primaire, générée par PostgreSQL |
| `products` | `tenant_id` | UUID | Obligatoire, FK `tenants`, suppression du tenant restreinte |
| `products` | `sku`, `name` | VARCHAR(80), VARCHAR(180) | Obligatoires; SKU unique dans le tenant |
| `products` | `description`, `unit` | TEXT, VARCHAR(40) | Obligatoire; valeurs par défaut `''` et `unit` |
| `products` | `is_active` | BOOLEAN | Obligatoire, défaut `true` |
| `products` | `lot_tracking_enabled`, `expiry_tracking_enabled` | BOOLEAN | Défaut `false`; l'expiration implique le suivi par lot; configuration immuable après lots, mouvements ou transferts |
| `products` | `metadata` | JSONB | Objet JSON, défaut `{}` |
| `products` | `created_by`, `updated_by` | UUID nullable | FK composite tenant/utilisateur |
| `products` | `workflow_instance_id` | UUID nullable | Référence réservée à l'intégration Workflow |
| `products` | `audit_version`, `version` | INTEGER | Obligatoires, défaut `1` |
| `products` | `deleted_at` | TIMESTAMPTZ nullable | Suppression logique réservée |
| `products` | `created_at`, `updated_at` | TIMESTAMPTZ | Obligatoires, défaut horodatage PostgreSQL |
| `stock_entries` | `id` | UUID | Clé primaire, générée par PostgreSQL |
| `stock_entries` | `tenant_id`, `product_id` | UUID | Obligatoires; FK produit composite tenant/id |
| `stock_entries` | `operation` | VARCHAR(3) | `IN` ou `OUT` |
| `stock_entries` | `quantity` | INTEGER | Strictement positive |
| `stock_entries` | `reference_code` | VARCHAR(120) nullable | Référence métier facultative |
| `stock_entries` | `reason` | TEXT | Obligatoire |
| `stock_entries` | `idempotency_key` | VARCHAR(128) | Obligatoire, unique dans le tenant |
| `stock_entries` | `created_by` | UUID nullable | FK composite tenant/utilisateur |
| `stock_entries` | `workflow_instance_id` | UUID nullable | Référence réservée à l'intégration Workflow |
| `stock_entries` | `audit_version` | INTEGER | Obligatoire, défaut `1` |
| `stock_entries` | `metadata` | JSONB | Objet JSON, défaut `{}` |
| `stock_entries` | `created_at` | TIMESTAMPTZ | Obligatoire, défaut horodatage PostgreSQL |
| `stock_entries` | `location_id` | UUID nullable | FK composite `(tenant_id, location_id)` vers `warehouse_locations`; NULL conserve les faits historiques |
| `stock_entries` | `lot_id` | UUID nullable | FK composite tenant/produit/lot; obligatoire par trigger pour les produits suivis par lot; NULL conserve les faits historiques |
| `product_lots` | `id`, `tenant_id`, `product_id`, `lot_number` | UUID, UUID, UUID, VARCHAR(100) | Numéro unique par produit/tenant; FK composites; RLS forcée |
| `product_lots` | `manufactured_on`, `expires_on` | DATE nullable | L'ordre des dates est contrôlé; une date d'expiration est requise si le produit l'impose |
| `product_lots` | `status`, `recall_reason`, `recalled_by`, `recalled_at` | VARCHAR(16), TEXT, UUID, TIMESTAMPTZ | `active` ou `recalled`; seul le rappel est une mutation permise; suppression interdite |
| `product_lots` | `idempotency_key`, `created_by`, `created_at` | VARCHAR(128), UUID nullable, TIMESTAMPTZ | Idempotence tenant-scoped; FK acteur composite |
| `stock_transfer_lines` | `lot_id` | UUID nullable | FK composite tenant/produit/lot; ligne unique par couple transfert/produit/lot; requis pour produits lot-tracked |
| `warehouses` | `id`, `tenant_id`, `code`, `name` | UUID, UUID, VARCHAR(80), VARCHAR(180) | Code unique par tenant; RLS forcée |
| `warehouses` | `is_active`, `created_at`, `updated_at` | BOOLEAN, TIMESTAMPTZ, TIMESTAMPTZ | Obligatoires |
| `warehouse_locations` | `id`, `tenant_id`, `warehouse_id`, `code`, `name` | UUID, UUID, UUID, VARCHAR(80), VARCHAR(180) | FK composite tenant/entrepôt; code unique dans l'entrepôt; RLS forcée |
| `warehouse_locations` | `is_active`, `is_virtual`, `created_at`, `updated_at` | BOOLEAN, BOOLEAN, TIMESTAMPTZ, TIMESTAMPTZ | Distingue les emplacements métier des emplacements virtuels de compatibilité |

`stock_entries` n'a volontairement ni `updated_at` ni `deleted_at`: le trigger
append-only interdit ces opérations pour préserver la preuve comptable du
mouvement.

## Contrat transactionnel

`StockService` valide les entrées avant d'ouvrir `TransactionService.runForTenant`.
Chaque requête et chaque verrou utilisent le même `trx` et le même contexte RLS.
Une création de mouvement verrouille la ligne du produit avec `FOR UPDATE`,
recalcule le solde et refuse une sortie qui le rendrait négatif.

Une clé `(tenant_id, idempotency_key)` ne peut désigner qu'un mouvement. Une
répétition identique renvoie l'entrée existante sans nouvel événement d'audit;
une réutilisation avec un contenu différent répond `409 IDEMPOTENCY_KEY_REUSED`.
L'unicité PostgreSQL arbitre également les courses entre requêtes concurrentes.

Pour un produit suivi par lot, le service verrouille le produit puis le lot,
vérifie son état et son expiration, et calcule le solde du couple
emplacement/lot avant une sortie. Les transferts appliquent le même contrôle
pour chaque ligne. Les déclencheurs PostgreSQL protègent aussi les insertions
directes dans le ledger et les lignes de transfert.

## Lectures paginées

`listProducts(tenantId, query)` filtre par statut actif et recherche partielle
insensible à la casse sur SKU/nom. `listMovements(tenantId, query)` filtre par
produit, sens `IN`/`OUT` et bornes temporelles ISO-8601 inclusives. Les deux
listes imposent une page à partir de 1 et une taille entre 1 et 100 (défaut 25),
et renvoient `items`, `page`, `pageSize`, `totalItems` et `totalPages`.

L'ordre est déterministe (`created_at DESC, id DESC`). Chaque liste utilise
une transaction tenant-scoped `REPEATABLE READ READ ONLY`, de sorte que le
nombre total et les lignes de la page soient calculés sur le même snapshot.
Les requêtes sont paginées par offset; l'insertion de nouveaux éléments entre
deux appels de page peut déplacer les offsets. Un curseur sera préférable
lorsque l'API publique et ses besoins d'export seront définis.

## Limites / prochaine tranche

## Gestion des référentiels (migration `202612030002_stock_master_crud`)

Les produits, entrepôts et emplacements ont des PATCH versionnés (`expectedVersion`)
et une désactivation logique via DELETE; le code/SKU et l'unité ainsi que les
indicateurs de traçabilité produit restent immuables. Les tables entrepôts et
emplacements portent désormais `version` (défaut 1) en plus de `updated_at`.
Les permissions `stock:products:update`, `stock:warehouses:update` et
`stock:locations:update` sont attribuées à `ORG_ADMIN` et `STOCK_MANAGER`.
Une fiche produit ou un emplacement avec un solde positif ne peut pas être
désactivé; un entrepôt ne peut pas l'être tant qu'il a des emplacements actifs.
Le ledger conserve ses garde-fous append-only, idempotence et absence de stock
négatif. Les écritures contrôlent la version et les invariants dans la même
transaction tenant-scoped. La migration `down` est réservée aux bases jetables.

- Les transferts inter-entrepôts avec expédition/réception et les réservations
  ne sont pas couverts par le transfert interne initial.
- Ajouter l'administration des indicateurs de suivi et l'intégration Workflow
  des rappels.
- Compléter l'audit métier pour les corrections et opérations futures.
- Compléter les contrats OpenAPI et l'audit des opérations futures.
- Valider avec le métier le SKU, les quantités décimales, les unités, les
  métadonnées et les règles de correction/annulation.
- Tester concurrence/idempotence sous charge avant usage opérationnel.

La migration est forward-only pour les environnements persistants. Son `down`
est réservé à une base PostgreSQL de test jetable.
