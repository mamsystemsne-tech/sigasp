# Domaine Stock

Le domaine fournit un catalogue produit minimal, des entrepôts et emplacements,
ainsi qu'un registre append-only de mouvements tenant-scoped. Les listes sont
paginées et filtrables. Les routes HTTP sont protégées par les permissions
`stock:read` et `stock:create`. Le détail des rôles et du bootstrap initial est décrit dans
[la documentation Auth/RBAC](../../../../docs/security/AUTHENTICATION-RBAC.md).

Les créations et modifications de produit, entrepôt et emplacement, ainsi que
les mouvements, propagent le même `trx` tenant-scoped aux tables métier et à
`audit_logs`. Les mises à jour utilisent `PATCH` avec `expectedVersion`; les
codes/SKU restent immuables. `DELETE` réalise une désactivation logique, avec
`expectedVersion`, sans effacer les références historiques. `ORG_ADMIN` et
`STOCK_MANAGER` reçoivent respectivement `stock:products:update`,
`stock:warehouses:update` et `stock:locations:update`.
Les mouvements sont idempotents, sérialisés par verrous et refusés s'ils
rendraient le stock négatif. Les corrections passent par un mouvement
compensatoire.

Un mouvement sans `locationId` utilise l'emplacement virtuel
`LEGACY/UNALLOCATED`; les écritures antérieures dont `location_id` est `NULL`
restent visibles dans ce solde. Sans filtre, le solde reste global. La route
`GET /api/v1/stock/products/:productId/balance` renvoie un objet
`{ productId, locationId, balance }`; `locationId` vaut `null` pour le solde
global. Un `lotId` facultatif permet de filtrer ce solde par lot.

Les produits peuvent activer `lotTrackingEnabled` et, en complément,
`expiryTrackingEnabled`. Un mouvement d'un produit suivi exige un lot actif;
un lot expiré ou rappelé est refusé pour toute entrée ou sortie. Le registre
append-only conserve `lot_id` nullable pour les mouvements préexistants. Voir
le [contrat Lots](../lots/README.md).

Les listes utilisent une pagination `page` (1-based) / `pageSize` (1 à 100),
un ordre stable décroissant par date puis ID, et une lecture
`REPEATABLE READ READ ONLY` pour que les items et leur total partagent le même
snapshot. Les filtres de produits sont recherche SKU/nom et statut actif; les
mouvements acceptent produit, emplacement, sens et intervalle ISO-8601 inclusif.
Les listes d'entrepôts et d'emplacements acceptent leurs filtres tenant-scoped.

Un produit ou emplacement avec solde positif ne peut pas être désactivé; un
entrepôt ayant des emplacements actifs ne peut pas être désactivé. Les
indicateurs de suivi par lot/expiration et l'unité du produit restent
immuables après sa création. La migration forward-only
`202612030002_stock_master_crud.js` ajoute les versions des entrepôts et
emplacements et les permissions; son `down` est réservé aux bases jetables.

Le document OpenAPI décrit les quinze opérations Stock, les filtres paginés, les
réponses réelles (commandes en snake_case; lectures selon leur schéma, dont la
liste des entrepôts qui conserve `is_active` et `created_at`), les paramètres
UUID, les erreurs HTTP et la sécurité Bearer.

Voir le [modèle, le dictionnaire et les limites du domaine](../../../../docs/database/STOCK-FOUNDATION.md).

Les migrations de fondation et de gestion sont `202611140001_stock_locations.js`
et `202612030002_stock_master_crud.js`.
Les transferts internes sont décrits dans le domaine Transfers. Les transferts
inter-entrepôts, événements métier et scénarios complets de workflow restent
à construire.
