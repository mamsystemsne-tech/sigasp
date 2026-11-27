# V25–V27 — Audit des limites Lots/Finance, Triangulation et Offline

## Statut et périmètre

Audit documentaire et de code des fonctions livrées et des frontières restant
à arbitrer. Les sources historiques sont lues uniquement; aucune migration
historique n'a été exécutée. Aucun code, API ou schéma n'est modifié.

## V25 — Lots et Finance

- La migration historique
  [`202605180002_extend_products_msi_model.js`](../../SIGASP/backend/db/migrations/202605180002_extend_products_msi_model.js)
  ajoute des indicateurs produit `cold_chain_required` et
  `narcotic_controlled`; le module pharmacie déclare notamment des ressources
  de suivi chaîne du froid et des workflows génériques dans
  [`pharmacy/routes.js`](../../SIGASP/backend/src/modules/pharmacy/routes.js).
  Ces déclarations ne définissent pas une chaîne de mesure, des seuils
  température ou un traitement d'alerte.
- La cible Lots fournit l'identité du lot, les dates de fabrication et
  péremption, les soldes, le rappel irréversible et le blocage des lots
  rappelés/expirés. Elle n'enregistre pas d'événements de température ou
  d'historique de chaîne du froid; voir le
  [contrat Lots](../../apps/api/src/modules/lots/README.md).
- Finance V2 utilise des montants `NUMERIC(18,2)` et une devise par journal ou
  paiement. Ses budgets sont attachés à des comptes de charge et contrôlent
  les écritures comptabilisées; le module ne porte ni conversion FX, ni
  clôture/exercices comptables, ni rapprochement bancaire, ni liaison aux
  factures Procurement. Ces limites sont précisées dans le
  [contrat Finance](../../apps/api/src/modules/finance/README.md).

## V26 — Triangulation

- La cible Procurement réalise déjà un rapprochement limité de facture :
  même devise que la commande, prix unitaire exact et quantité cumulée
  facturée ne dépassant pas la quantité reçue. Tout écart exige une instance
  Workflow d'exception; l'approbation de cette exception est distincte du
  paiement ou de la comptabilisation Finance. Voir
  [`createSupplierInvoice`](../../apps/api/src/modules/procurement/procurement.service.js)
  et le [contrat Procurement](../../apps/api/src/modules/procurement/README.md).
- Le module
  [Triangulation](../../apps/api/src/modules/triangulation/README.md) est un
  squelette sans contrôleur, service, repository, API ou tests dédiés. La route
  historique
  [`invoicing/routes.js`](../../SIGASP/backend/src/modules/invoicing/routes.js)
  énumère des ressources facture et états génériques, mais ne spécifie pas les
  tolérances ni le traitement métier d'un rapprochement à trois voies.
- Le parcours transversal Procurement → Stock/Lots → facture est maintenant
  couvert au niveau service/PostgreSQL dans
  [`procurement.integration.spec.js`](../../apps/api/test/procurement.integration.spec.js),
  selon le périmètre borné par
  [ADR-0015](../architecture/ADR-0015-procurement-stock-receipt.md). Il ne
  constitue pas un test HTTP/RBAC de bout en bout et ne valide pas les
  politiques de rapprochement à trois voies décrites ci-dessous.

Les décisions nécessaires incluent les tolérances quantitatives et financières,
les règles d'arrondi/taxe, les réceptions partielles, les doublons, les motifs
d'exception, les rôles d'approbation et le moment de comptabilisation/paiement.
Le rapprochement exact déjà livré ne vaut pas approbation de ces politiques.

## V27 — Synchronisation Offline

- Le service source
  [`sync/service.js`](../../SIGASP/backend/src/modules/sync/service.js)
  accepte un ensemble générique de tables et d'opérations `INSERT`/`UPDATE`/
  `DELETE`. Il compare `updatedAt` au serveur et enregistre un conflit
  `server-newer`; le succès journalise également `last-write-wins`. Cette
  logique historique ne définit pas une stratégie de fusion sûre pour chaque
  domaine et n'est pas reprise comme règle cible.
- L'Offline V2 accepte uniquement les commandes métier
  `stock.movement.record`, `procurement.request.create` et
  `finance.payment.create`. Les séquences d'appareil sont ordonnées,
  l'idempotence et les permissions du domaine sont vérifiées, et les résultats
  sont servis via une outbox acquittable. La révocation d'appareil est
  irréversible; les tombstones des ressources métier, les versions optimistes
  par entité et la réplication générique restent absents. Voir le
  [contrat Offline](../../apps/api/src/modules/offline/README.md) et
  [`offline.integration.spec.js`](../../apps/api/test/offline.integration.spec.js).
- La stratégie de test actuelle énumère aussi les conflits de version et
  tombstones métier comme objectifs Offline; ces scénarios ne sont pas
  couverts par le contrat livré. La stratégie a été annotée pour distinguer
  ces objectifs V27 des tests du socle actuel.

Avant extension, il faut approuver les modèles de version, conflits et
tombstones, les commandes autorisées par domaine, la reprise des opérations
partielles et l'accès de lecture hors ligne. Les opérations append-only du
socle actuel ne doivent pas être converties en mutations génériques.

## Validation du socle livré

- `npm run test:unit --workspace @sigasp/api` : 12 fichiers, 82 tests passés.
- `npm run test:integration --workspace @sigasp/api` avec
  `RUN_PG_INTEGRATION=true` : 10 fichiers, 47 tests passés sur PostgreSQL 16
  épinglé, avec les rôles bootstrap/runtime/migrator du dépôt.
- Le conteneur PostgreSQL était jetable, sans volume persistant, et a été
  arrêté après les tests. Les tests appellent les migrations Knex cibles
  actives; aucune migration historique n'a été exécutée.

## Suite sûre

Conserver le rapprochement exact Procurement, les limites Lots/Finance et les
trois commandes Offline comme périmètre vérifié. Les règles V25 de chaîne du
froid/FX/clôture, les tolérances V26 et les capacités génériques V27 restent
bloquées. La certification V28 reste non vérifiée sur un environnement de
production et le parcours E2E Procurement → Stock reste non livré.
