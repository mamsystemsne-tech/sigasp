# ADR-0012 — Échéances Workflow et détection des retards

Statut : accepté pour les échéances explicites et la consultation des retards.

## Contexte

Un ordonnanceur, un service de notification et une politique de délais
automatiques ne sont pas présents dans le socle. Introduire des durées fixes
ou simuler des escalades créerait une règle métier implicite.

## Décision

- Un gestionnaire peut fournir une date limite ISO 8601 avec fuseau lors d'une
  affectation. Aucun délai n'est créé par défaut.
- Une délégation conserve la date limite existante. Une réaffectation peut
  conserver, remplacer ou effacer la date; chaque changement est un nouvel
  événement append-only et audité. L'idempotence distingue un champ omis
  (`deadline_specified = false`, conservation) d'un `null` explicite (effacement).
- `GET /workflows/overdue` (permission `workflow:read`) expose au plus 100
  affectations courantes échues dont l'état possède encore une transition
  sortante. Le résultat est trié par échéance et reste tenant-scoped.
- La liste est calculée à la lecture. Elle ne modifie pas l'état Workflow et
  ne déclenche ni notification ni escalade.
- Les données existantes reçoivent une échéance nulle; aucun backfill arbitraire.

## Conséquences

Les responsables peuvent dater manuellement une étape et repérer les retards
depuis l'API, sans durée par défaut ni tâche de fond. Il reste à définir les
SLA par type de workflow, les règles d'escalade, les destinataires, les canaux,
les reprises idempotentes et l'exploitation d'un ordonnanceur.

## Migration et retour arrière

`202611170004_workflow_assignment_deadlines.js` ajoute les colonnes d'échéance
à `workflow_assignments` et un index partiel pour la lecture des retards. Le
rollback supprime les dates ajoutées et doit être exécuté uniquement sur une
base PostgreSQL de test jetable.
