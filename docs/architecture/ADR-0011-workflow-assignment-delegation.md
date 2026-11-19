# ADR-0011 — Affectation et délégation Workflow

Statut : accepté pour l'incrément initial de responsabilité nominative.

Les échéances explicites et la consultation des retards sont définies par
l'[ADR-0012](./ADR-0012-workflow-deadlines.md); les SLA automatiques,
escalades et notifications restent hors périmètre.

## Contexte

Les transitions Workflow étaient autorisées uniquement par permission RBAC.
Cela ne permettait pas de désigner un responsable ni de déléguer une étape
sans confondre l'affectation métier et le rôle de l'utilisateur.

## Décision

- Une affectation vise un utilisateur actif du même tenant qui possède une
  permission pour au moins une transition sortante de l'état courant.
- Une affectation est rattachée à l'état et à la version de l'instance; si elle
  existe, seul son titulaire peut exécuter une transition, sous réserve de la
  permission de cette transition et de la séparation des tâches.
- `ORG_ADMIN` et `WORKFLOW_MANAGER` peuvent affecter ou réaffecter. Un titulaire
  ayant `workflow:delegate` peut déléguer à un autre utilisateur éligible.
- Chaque changement d'affectation est un événement idempotent, append-only,
  audité dans la même transaction tenant-local et conservé après une transition.
- La chaîne de remplacement est limitée par FK au même tenant, à la même
  instance, au même état et à la même version. Des index uniques interdisent
  plusieurs racines ou successeurs concurrents; le verrou de l'instance
  sérialise les commandes applicatives.
- Les instances non affectées gardent le comportement antérieur, fondé sur la
  permission RBAC et la séparation des tâches.
- Les SLA automatiques, les escalades et les notifications ne sont pas inclus;
  ils nécessitent une politique de durée et un ordonnanceur opérable. Les
  échéances manuelles et la consultation des retards relèvent de l'ADR-0012.

## Conséquences

Les affectations ne remplacent pas RBAC : elles ajoutent une restriction
nominative à la permission de transition. Un compte qui perd son rôle ne peut
plus être affecté ou déléguer; un administrateur peut réaffecter l'étape. Une
nouvelle transition incrémente la version et clôt implicitement l'affectation
précédente, sans altérer l'historique.

## Migration et retour arrière

`202611170003_workflow_assignments.js` ajoute la table tenant-scoped et ses
permissions sans modifier les migrations déjà appliquées. Le rollback
supprime l'historique d'affectation; il est réservé aux bases de test jetables.
