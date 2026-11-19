# Domaine Transfers

Le premier incrément expose:

| Méthode | Route | Permission |
|---|---|---|
| `POST` | `/api/v1/transfers` | `transfers:create` |
| `GET` | `/api/v1/transfers` | `transfers:read` |
| `GET` | `/api/v1/transfers/:id` | `transfers:read` |
| `POST` | `/api/v1/transfers/:id/execute` | `transfers:execute` |
| `POST` | `/api/v1/transfers/:id/cancel` | `transfers:cancel` |

La création reçoit `sourceLocationId`, `destinationLocationId`, `reason`,
`idempotencyKey` et `lines` (`productId`, `quantity`, `lotId` facultatif), avec un
`approvalDefinitionId` facultatif. Chaque transfert est tenant-scoped, relie
deux emplacements actifs, potentiellement dans des entrepôts différents. La
réponse expose `warehouseId` (source) et `destinationWarehouseId`. Un transfert
inter-entrepôts est un déplacement immédiat et atomique; il ne représente pas
un stock en transit, une réception différée ni une gestion d'écart. Chaque
transfert contient au moins une ligne par couple produit/lot. Un produit suivi
par lot exige un `lotId`; plusieurs lots
du même produit peuvent être transférés sur des lignes distinctes. La liste
est paginée (`page`, `pageSize`) et peut filtrer par statut
`pending`, `completed` ou `cancelled`.

La création idempotente produit un transfert `pending`; elle ne réserve pas le
stock. La disponibilité est revérifiée à l'exécution. Sous une transaction
tenant-scoped unique, l'exécution verrouille les emplacements puis les produits
dans un ordre déterministe, vérifie toutes les quantités, écrit un mouvement
`OUT` à la source et un `IN` à destination par ligne, écrit les audits et passe
le transfert à `completed`. Toute insuffisance annule l'ensemble. Une répétition
d'exécution d'un transfert complété renvoie le résultat sans nouvelle écriture.
Seul un transfert `pending` peut être annulé; répéter l'annulation d'un
transfert déjà `cancelled` ne crée pas de nouvel audit ni d'écriture de stock.
Si `approvalDefinitionId` est fourni, une instance de workflow
`STOCK_TRANSFER` est créée dans la même transaction. L'exécution reste bloquée
tant que toutes les instances liées ne sont pas à l'état `approved`.

Le document OpenAPI décrit les cinq opérations, les lignes de transfert, le
filtre d'état paginé, les réponses avec entrepôts source/destination et
workflows liés, les paramètres UUID, les erreurs HTTP et la sécurité Bearer.

Les clés d'idempotence sont uniques par tenant. Les lignes sont immuables; les
tables appliquent une RLS forcée et des FK composites tenant/entrepôt/
emplacement/produit. PostgreSQL protège les transitions terminales et exige au
moins une ligne par transfert.

L'audit transactionnel enregistre la création (`pending`), chaque mouvement
append-only avec sa direction source/destination, l'achèvement ou l'annulation
avec l'état précédent et l'état final, ainsi que l'instance Workflow liée si
une approbation est demandée. Les événements HTTP partagent le `requestId` de
la réponse; un rejeu idempotent ou une annulation répétée ne crée pas de
nouveau changement ni de nouvel événement.

La migration de base est `202611140002_stock_transfers.js`; la compatibilité
lot-aware est ajoutée par `202611140005_lot_traceability.js`; la migration
forward-only `202611170002_cross_warehouse_transfers.js` autorise les
emplacements source et destination à appartenir à deux entrepôts distincts,
avec FK composites préservant leur rattachement exact. L'expédition/réception
différée, le stock en transit, la gestion d'écart, l'annulation après
exécution, les réservations et les approbations multi-étapes restent hors
périmètre.
