# V23 — Analyse du catalogue, des mouvements et des écarts Stock

## Statut et périmètre

Analyse documentaire et de code. La réception Procurement vers Stock/Lots est
maintenant livrée dans le périmètre borné par [ADR-0015](../architecture/ADR-0015-procurement-stock-receipt.md).
Les migrations historiques et fichiers source restent des éléments d'analyse
uniquement et n'ont pas été exécutés.

## Constats prouvés

### Catalogue, unités, mouvements et inventaire physique

- Le
  [cahier des charges historique](../../SIGASP/docs/CAHIER_DES_CHARGES.md)
  demande un catalogue MSI enrichi (catégories/types, unité de mesure, famille
  WHO/CLIC, fabricant, qualité, capacités de service, canaux, traçabilité lot,
  péremption, chaîne du froid, contrôle narcotique et seuils minimum/maximum).
  Le service source
  [`products/service.js`](../../SIGASP/backend/src/modules/products/service.js)
  expose plusieurs de ces champs; `unit` et `unitOfMeasure` sont deux champs
  distincts, sans règle de conversion démontrée.
- La route source
  [`inventory/routes.js`](../../SIGASP/backend/src/modules/inventory/routes.js)
  déclare des ressources `cycle_counts`, `stock_reservations` et
  `quality_controls` ainsi que des workflows génériques Count/Reserve/Inspect/
  Quarantine/Release/Adjust. Cette déclaration générique ne démontre ni les
  transitions, ni les écritures de stock correspondantes.
- Les fiches
  [M3 App 1](<../../SIGASP/docs/excel/Stock/M3 App 1 Exemple de fiche de stock.xlsx>)
  et [M3 App 5](<../../SIGASP/docs/excel/Stock/M3 App 5 Exemple de fiche d'inventaire.xlsx>)
  affichent respectivement unités/seuils/consommation et un rapprochement entre
  comptage physique, fiche de stock et différence, avec inventaire autorisé.
  Les [M3 App 7](<../../SIGASP/docs/excel/Stock/M3 App 7 Exemple de bon de livraison.xlsx>)
  et [M3 App 8](<../../SIGASP/docs/excel/Stock/M3 App 8 Exemple d'avis de réception de marchandise.xlsx>)
  comportent notamment destination/livraison et quantités endommagées avec
  description du dommage. Ces formulaires ne définissent pas une règle de
  comptabilisation ou d'approbation.
- Le produit canonique cible actuel contient `sku`, `name`, `description`,
  une chaîne libre `unit` et les indicateurs lot/péremption. Il ne contient pas
  le catalogue MSI étendu, un référentiel d'unités/conversions, les capacités
  de service/canaux ni les niveaux minimum/maximum.
- Le ledger cible est append-only et n'accepte que `IN`/`OUT` avec quantité
  entière. Les soldes sont calculés par produit, emplacement et lot; le
  mouvement sans emplacement utilise `UNALLOCATED`. L'API expose catalogue,
  entrepôts, emplacements, mouvements filtrés et soldes sous `stock:read` /
  `stock:create`. Aucun type de mouvement `ADJUSTMENT` ou parcours d'inventaire
  physique n'est exposé.
- Le test unitaire Stock ciblé a été exécuté :
  `npm exec --workspace @sigasp/api -- vitest run test/stock.service.spec.js --reporter=dot`
  — 14 tests passés, 0 échoué. Les tests PostgreSQL ciblés
  [`stock.integration.spec.js`](../../apps/api/test/stock.integration.spec.js)
  et [`transfers.integration.spec.js`](../../apps/api/test/transfers.integration.spec.js)
  ont ensuite passé ensemble : 2 fichiers, 9 tests, sur un PostgreSQL 16
  jetable avec les rôles du bootstrap du dépôt et `--maxWorkers=1`. Ils couvrent
  notamment idempotence/solde/audit, stock négatif, isolation tenant,
  append-only, concurrence, exécution inter-entrepôts et atomicité. Le
  conteneur temporaire a été arrêté après le test.

### Réception d'une commande et entrée de stock

- Le [cahier des charges historique](../../SIGASP/docs/CAHIER_DES_CHARGES.md)
  demande la réception partielle ou complète des commandes, l'enregistrement
  des entrées/sorties de stock et le refus d'une sortie si le stock est
  insuffisant.
- Dans le service historique
  [`purchases/service.js`](../../SIGASP/backend/src/modules/purchases/service.js),
  `receive` accepte des quantités par ligne, vérifie le reliquat, met à jour
  `received_quantity` et appelle le repository Stock pour créer une entrée
  `IN`. La route
  [`purchases/routes.js`](../../SIGASP/backend/src/modules/purchases/routes.js)
  exécute ce traitement dans `withTenantContext` et transmet le même
  `executor`. Cette implémentation source ne précise ni emplacement ni lot.
- Le service Stock historique
  [`stock/service.js`](../../SIGASP/backend/src/modules/stock/service.js)
  limite les opérations à `IN`/`OUT`, calcule le solde à partir du registre et
  bloque une sortie insuffisante. Sa quantité est entière. Les tests ciblés
  lus pour `purchases` et `receivings` ne démontrent pas ce parcours
  réception-vers-stock.
- Les formulaires historiques de
  [remise de stock](<../../SIGASP/docs/excel/Stock/M3 App 2 Exemple de formulaire de remise de stock.xlsx>)
  et de [fiche de stock](<../../SIGASP/docs/excel/Stock/M3 App 1 Exemple de fiche de stock.xlsx>)
  présentent des champs de numéro de lot, péremption, destination, quantités,
  pièce de réception/livraison et signature. Ce sont des formulaires de
  référence; ils ne définissent pas à eux seuls les validations/API du modèle
  V2.

### Réception Procurement de la cible V2

- [`createReceipt`](../../apps/api/src/modules/procurement/procurement.service.js)
  verrouille la commande et ses lignes, applique une réception partielle,
  refuse le dépassement cumulé, gère l'idempotence et inscrit l'audit dans la
  même transaction tenant-scoped. Les lignes produit créent aussi un mouvement
  Stock `IN` dans ce même `trx`; une clé étrangère composite et un trigger
  vérifient le lien produit/tenant/quantité.
- Le schéma de requête et le
  [contrat OpenAPI](../../apps/api/src/modules/procurement/procurement.openapi.js)
  accepte un emplacement et un lot existant par ligne stockable. L'unité doit
  correspondre exactement à l'unité du produit; les quantités fractionnaires
  sont refusées sans conversion. Les lignes sans produit restent Procurement
  uniquement.
- Les tests PostgreSQL de
  [`procurement.integration.spec.js`](../../apps/api/test/procurement.integration.spec.js)
  couvrent l'approbation, l'attribution, la réception vers Stock/Lots, le
  rejeu, la sur-réception et le rollback d'une entrée invalide.
- Une ligne de demande peut avoir `product_id` nul et sa quantité est
  `NUMERIC(18,3)` dans
  [`202611140004_procurement_core.js`](../../apps/api/src/database/migrations/202611140004_procurement_core.js).
  À l'inverse, le schéma cible des mouvements Stock n'accepte que des
  quantités entières; les produits suivis par lot exigent un `lotId`, et une
  entrée sans `locationId` est affectée à l'emplacement virtuel
  `UNALLOCATED`. Voir
  [`stock.schemas.js`](../../apps/api/src/modules/stock/stock.schemas.js) et
  [`stock.service.js`](../../apps/api/src/modules/stock/stock.service.js).

### Ajustements et éliminations

- La fiche de stock
  [M3 App 1](<../../SIGASP/docs/excel/Stock/M3 App 1 Exemple de fiche de stock.xlsx>)
  distingue les entrées, sorties et pertes/ajustements, sans définir une
  opération d'ajustement, son approbation, ni sa règle de calcul.
- Le formulaire
  [M3 App 6 — élimination](<../../SIGASP/docs/excel/Stock/M3 App 6 Exemple de formulaire d'élimination de stock.xlsx>)
  mentionne le lot/péremption, quantité, coût, motif, demande, autorisation
  et vérification financière.
- Les migrations historiques décrivent deux formes distinctes :
  [`202604040001_add_warehouses_and_transfers.js`](../../SIGASP/backend/db/migrations/202604040001_add_warehouses_and_transfers.js)
  crée `stock_disposal_requests`/`stock_disposal_items` avec types
  `scrap`/`donation`/`return_supplier`/`expired` et états
  `pending`/`approved`/`completed`/`rejected`; tandis que
  [`202604070001_add_remaining_saas_modules_new.js`](../../SIGASP/backend/db/migrations/202604070001_add_remaining_saas_modules_new.js)
  crée `stock_disposals` avec motifs
  `DAMAGE`/`EXPIRY`/`OBSOLETE`/`ADJUSTMENT`/`OTHER` et états
  `PENDING`/`APPROVED`/`COMPLETED`.
- Le service et le repository historiques
  [`stock-disposal`](../../SIGASP/backend/src/modules/stock-disposal)
  ne traitent que le CRUD de `stock_disposals`; les routes exposent lecture,
  création, mise à jour et suppression, sans transition d'approbation ou
  mouvement de stock dédié. Les routes appellent `withTenantContext`, mais le
  service/repository reçoit `fastify.db` et ne reçoit pas le `trx` du callback;
  sa propagation transactionnelle tenant-scoped n'est donc pas démontrée.
  Les deux modèles historiques sont distincts et leur exécution ne démontre
  pas de workflow unifié.
- La cible V2 ne contient pas de module/migration d'élimination ou d'ajustement
  parmi les objets canoniques audités.

## Décisions déléguées pour la réception Procurement→Stock/Lots

Sous délégation explicite, le contrat livré est limité ainsi :

1. Une ligne avec `productId` est stockable; une ligne sans produit ne crée
   aucun mouvement.
2. L'unité de la commande et celle du produit doivent être égales; aucune
   conversion n'est faite.
3. La quantité Stock doit être entière et compatible PostgreSQL `INTEGER`;
   toute fraction ou valeur hors plage est rejetée.
4. Chaque ligne stockable requiert un emplacement actif non virtuel. Les
   produits suivis par lot requièrent un lot existant, actif et valide.
5. Une ligne de réception peut représenter un seul lot. La ventilation entre
   plusieurs lots, la création du lot à la réception et les backfills des
   anciennes réceptions sont exclus.
6. La réception, les mouvements, les lignes append-only et leurs audits sont
   committés ou annulés ensemble. Le rejeu compare également emplacement et
   lot et ne duplique pas le mouvement.

Les preuves et la migration forward-only sont documentées dans ADR-0015,
`202611190001_procurement_stock_receipts.js` et les tests PostgreSQL.

## Décisions encore ouvertes

1. **Catalogue et unités** : préciser les référentiels autorisés pour les
   unités, catégories, capacités et canaux, la relation entre `unit` et
   `unitOfMeasure`, les conversions éventuelles et le sens des seuils de stock
   minimum/maximum.
2. **Inventaire physique et ajustements** : définir l'autorité du comptage,
   les rôles d'approbation, la validation d'un écart, l'écriture du mouvement
   correctif, son idempotence et son traitement par emplacement/lot.
3. **Élimination** : approuver les motifs, effets sur les lots et soldes,
   états/transitions, rôle d'autorisation, moment de sortie du stock, coût
   financier et exigences d'audit.

Ces sujets restent préalables à toute migration ou extension OpenAPI hors du
périmètre réception borné. Les autres choix historiques ne sont pas réputés
approuvés.

## Suite sûre

Maintenir le périmètre réception dans ADR-0015. Ajouter des scénarios
PostgreSQL positifs/négatifs tenant, unité, emplacement, lot, quantité,
concurrence et rollback si le contrat évolue. L'E2E HTTP/RBAC et la
réconciliation des anciennes réceptions restent à traiter séparément. Aucune
migration historique ne doit être lancée.
