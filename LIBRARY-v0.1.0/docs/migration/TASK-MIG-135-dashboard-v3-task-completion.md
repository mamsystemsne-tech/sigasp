# MIG-135 — taux de tâches pour Dashboard V3

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/dashboard.v3.html`, panneau « Project Completion Rate » répété deux fois.
- Cible : `/dashboard/v3`, `apps/web/app/(protected)/dashboard/v3/page.js`.
- Contrat LIBRARY : `Task` possède un propriétaire et les statuts `OPEN`, `ON_HOLD`, `RESOLVED`, `DUPLICATE`, `INVALID`, `WONT_FIX`, `CLOSED`; il n'existe pas de modèle Projet.

## Lot

- Les deux panneaux sont adaptés en « Taux de tâches » et « Tâches actives », pour éviter de présenter des tâches comme des projets.
- Le résumé agrège les tâches du propriétaire de session côté serveur. `RESOLVED` et `CLOSED` comptent comme terminées; tout autre statut compte comme actif.
- Un progrès accessible annonce le pourcentage et ses valeurs min/max. Les autres blocs sans source correspondante restent en état vide.

## Validation

- Tests ciblés : PASS, 17/17; suite complète : PASS, 185/185; lint : PASS; build de production : PASS, 116 routes.
- Revue visuelle authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : l'indicateur de tâches est relié aux données du compte; les autres métriques V3 et la revue visuelle restent en attente.
