# V24 — Analyse des sources Workflow et Procurement

## Statut et périmètre

Comparaison documentaire et de code en lecture seule des échéances Workflow,
des budgets, des alertes et de l'accès fournisseur. Aucune règle historique
n'est considérée comme approuvée; aucun code, contrat HTTP ou schéma n'est
modifié. Les tests exécutés utilisent seulement PostgreSQL jetable et les
migrations cibles actives.

## Constats prouvés

### Délais, retards et notifications

- L'[ADR-0012](../architecture/ADR-0012-workflow-deadlines.md) approuve les
  échéances explicites et la consultation des retards, pas les SLA
  automatiques. Dans la cible, un gestionnaire peut fournir `dueAt`; aucun
  délai n'est créé par défaut. Une délégation conserve l'échéance, tandis
  qu'une réaffectation peut la conserver, la remplacer ou l'effacer.
- `GET /workflows/overdue`, protégé par `workflow:read`, retourne au plus
  100 affectations courantes échues dont l'état possède encore une transition
  sortante. La requête est tenant-scoped et en lecture seule; elle ne modifie
  pas l'instance et ne déclenche ni notification ni escalade. Voir le
  [contrat Workflow cible](../../apps/api/src/modules/workflow/README.md) et
  les tests
  [`workflow.integration.spec.js`](../../apps/api/test/workflow.integration.spec.js).
- Le service historique
  [`workflow.service.js`](../../SIGASP/backend/src/modules/workflow/workflow.service.js)
  utilise une liste d'états par défaut codée en dur et émet des événements via
  [`workflow.events.js`](../../SIGASP/backend/src/modules/workflow/workflow.events.js),
  un `EventEmitter` en mémoire. Ce code ne démontre ni ordonnanceur durable,
  ni politique de SLA, ni livraison de notifications.
- Le module historique
  [`alerts/service.js`](../../SIGASP/backend/src/modules/alerts/service.js)
  contient des seuils codés en dur (alertes budget à 85 %/100 %, retard
  fournisseur après 7/14 jours) et un rafraîchissement déclenché par
  [`POST /alerts/smart/refresh`](../../SIGASP/backend/src/modules/alerts/routes.js).
  La route historique
  [`notifications/routes.js`](../../SIGASP/backend/src/modules/notifications/routes.js)
  retourne des compteurs d'alertes et de synchronisations, pas un canal
  d'envoi. Ces comportements source ne fixent pas la politique V2.

### Budgets et portail fournisseur

- Le service historique
  [`budgets/service.js`](../../SIGASP/backend/src/modules/budgets/service.js)
  gère des budgets génériques avec catégorie et période, vérifie le
  chevauchement des périodes et expose une mise à jour de la dépense.
  L'association de ces budgets aux demandes, commandes ou réceptions
  Procurement n'est pas démontrée par les routes et services lus. Les routes
  ouvrent un contexte tenant, mais le service et le repository construisent
  leurs requêtes depuis `fastify.db` et ne reçoivent pas le `trx` du callback;
  la propagation transactionnelle n'est donc pas établie.
- La cible dispose déjà de budgets Finance par compte de charge : période sans
  chevauchement, montants immuables et contrôle des dépenses comptabilisées
  avec verrouillage et refus des dépassements. Le
  [contrat Finance](../../apps/api/src/modules/finance/README.md) confirme
  explicitement que ces budgets ne sont pas reliés aux demandes/commandes
  Procurement.
- Procurement V2 expose fournisseurs, demandes, offres, attribution,
  commandes, réceptions partielles et factures avec exceptions Workflow. Son
  [contrat cible](../../apps/api/src/modules/procurement/README.md) indique
  que budgets dédiés, invitations/portail fournisseur, paiement de facture et
  intégration Stock/Lots ne sont pas livrés. Les routes historiques
  [`suppliers/routes.js`](../../SIGASP/backend/src/modules/suppliers/routes.js)
  démontrent un CRUD fournisseur pour les utilisateurs authentifiés, pas un
  portail externe ou un parcours d'invitation.

## Décisions métier ouvertes

1. **SLA Workflow** : définir par type de workflow les états et événements
   éligibles, le calendrier applicable, les pauses, les changements
   d'échéance et les effets d'une transition ou d'une réaffectation.
2. **Escalade et notification** : préciser seuils, destinataires, canaux,
   permissions, contenu, fréquence, idempotence, reprises et exploitation de
   l'ordonnanceur. Les seuils historiques 85 %/100 % et 7/14 jours ne sont pas
   repris sans approbation.
3. **Budgets Procurement** : décider quand un montant devient engagé (demande,
   attribution, commande ou réception), quand il devient dépensé, comment les
   annulations et factures sont rapprochées, et quelles règles s'appliquent
   aux périodes, devises, dépassements et dérogations.
4. **Portail fournisseur** : définir l'identité externe, les invitations,
   l'association fournisseur/tenant, les opérations autorisées, les données
   visibles et les règles de fichiers avant toute API ou permission externe.
5. **Intégrations inter-domaines** : arbitrer séparément les paiements de
   factures, la réception vers Stock/Lots et la triangulation; les dépendances
   Stock/Lots identifiées dans l'analyse V23 sont désormais couvertes par le
   contrat limité d'ADR-0015. Cela ne tranche ni la triangulation ni les autres
   intégrations hors de ce périmètre.

Les contrats et migrations ne doivent pas être étendus à partir des seuils
historiques ou du seul modèle Finance. Ces choix influencent les permissions,
les transactions tenant-locales, l'idempotence, l'audit et la concurrence.

## Validation exécutée

Commande :

```text
npm exec --workspace @sigasp/api -- vitest run test/workflow.service.spec.js test/procurement.service.spec.js test/workflow.integration.spec.js test/procurement.integration.spec.js --maxWorkers=1 --reporter=dot
```

Résultat : 4 fichiers et 20 tests passés. Les tests d'intégration ont utilisé
le bootstrap de rôles du dépôt et l'image PostgreSQL 16 épinglée, sur un
conteneur sans volume persistant; le conteneur a été arrêté après exécution.
Aucune migration historique n'a été exécutée.

## Suite sûre

Garder les échéances manuelles et les budgets Finance actuels comme périmètre
livré. Les SLA automatiques, escalades, notifications, budgets dédiés et
portail fournisseur restent bloqués jusqu'à approbation des politiques
ci-dessus. Aucun changement de schéma, d'OpenAPI ou de permissions n'est
justifié par cette analyse seule.
