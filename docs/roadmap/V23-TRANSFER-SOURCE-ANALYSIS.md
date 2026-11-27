# V23 — Analyse des sources Transferts

## Statut

Analyse source effectuée en lecture seule. La baseline V22 est approuvée
uniquement pour le schéma effectivement livré, conformément à
[ADR-0013](../architecture/ADR-0013-v22-canonical-schema-approval.md).
Cette approbation ne tranche pas les comportements de transfert différé.

## Constats prouvés

### Source historique

- La migration historique
  [`202604040001_add_warehouses_and_transfers.js`](../../SIGASP/backend/db/migrations/202604040001_add_warehouses_and_transfers.js)
  définit `warehouse_transfers` avec les états `pending`, `shipped`,
  `received`, `cancelled`, les dates `shipped_at` et `received_at` et des
  lignes produit/quantité.
- Le service source
  [`warehouse-transfers/service.js`](../../SIGASP/backend/src/modules/warehouse-transfers/service.js)
  expose la création, mise à jour, suppression et `approveTransfer`. Cette
  dernière n'accepte que `pending`, déplace immédiatement les quantités source
  vers la destination et passe ensuite l'état à `completed`. Il n'expose pas
  d'opérations `ship` ou `receive` qui réaliseraient les états et dates de la
  migration.
- La route source
  [`warehouse-transfers/routes.js`](../../SIGASP/backend/src/modules/warehouse-transfers/routes.js)
  expose `POST /:id/approve`, pas de route dédiée d'expédition/réception.
- Le module source
  [`internal-transfers`](../../SIGASP/backend/src/modules/internal-transfers)
  couvre le déplacement entre emplacements du même entrepôt avec une
  exécution et une annulation. Son repository effectue les mises à jour de
  soldes directement via `db`; ce code n'établit pas à lui seul un protocole
  fiable de transfert avec réception différée.
- Le [cahier des charges historique](../../SIGASP/docs/CAHIER_DES_CHARGES.md)
  exige des entrées/sorties de stock, le refus des sorties insuffisantes et
  la réception partielle des commandes d'achat. Il a ommis de spécifier les
  transitions d'expédition/réception d'un transfert entre entrepôts.
  [WORKFLOWS.md](../../SIGASP/docs/WORKFLOWS.md) et
  [DOMAIN_MODEL.md](../../SIGASP/docs/DOMAIN_MODEL.md) sont des placeholders.

### Cible V2 vérifiée

- [ADR-0010](../architecture/ADR-0010-cross-warehouse-stock-transfers.md)
  approuve les transferts inter-entrepôts immédiats et atomiques, sans quantité
  en transit, expédition ni réception différée.
- Le service cible
  [`transfers.service.js`](../../apps/api/src/modules/transfers/transfers.service.js)
  crée et exécute les mouvements dans une transaction tenant-scoped. La
  migration `202611170002_cross_warehouse_transfers.js` ajoute l'entrepôt de
  destination en préservant les transferts préexistants.
- Le test
  [`transfers.integration.spec.js`](../../apps/api/test/transfers.integration.spec.js)
  couvre l'exécution inter-entrepôts, l'idempotence, l'atomicité et les
  scénarios négatifs de portée/état. Exécuté avec
  [`stock.integration.spec.js`](../../apps/api/test/stock.integration.spec.js)
  sur PostgreSQL 16 jetable, le lot séquentiel a passé 2 fichiers et 9 tests;
  le conteneur temporaire a été arrêté après l'exécution.

## Conclusion

L'archive fournit un modèle de données qui mentionne `shipped`/`received`,
mais son service associé n'implémente pas ce cycle; les documents fonctionnels
disponibles ne définissent pas ses règles. Ce constat est insuffisant pour
activer ces états sans inventer le moment de sortie du stock, les quantités
en transit, la réception partielle, les écarts, l'annulation après expédition
ou le traitement des lots.

La cible V2 reste donc volontairement limitée au transfert immédiat déjà
approuvé et livré. Aucune migration historique n'a été exécutée et aucune
migration cible n'est proposée par cette analyse.

## Prochaine décision nécessaire

Avant de concevoir un transfert différé, le métier doit préciser au minimum :

- à quelle étape le stock quitte la disponibilité source et quand il devient
  disponible à destination;
- si une réception partielle est permise et comment traiter les quantités
  manquantes, excédentaires, endommagées ou refusées;
- les états et transitions autorisés, y compris les conditions d'annulation;
- les conséquences pour les lots, les dates de péremption, l'audit, RBAC,
  l'idempotence et la reprise après interruption.

Ces points restent des décisions ouvertes; aucune valeur par défaut n'est
inférée de l'enum historique.
