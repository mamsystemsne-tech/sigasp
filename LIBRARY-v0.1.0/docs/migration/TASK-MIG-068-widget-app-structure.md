# MIG-068 — tableau Gull App widgets

## Correspondance

- Sources : `TEMPLATE/gull/html/src/widget-app.html` et `TEMPLATE/gull/html/src/layout1/widget-app.html`.
- Route cible : `/widgets/app`, `apps/web/components/widgets/WidgetAppPage.jsx`.
- La page générique précédente est remplacée par la hiérarchie de widgets Gull : Projects, Work List, earnings, travel, mutual friends, notifications, comments, messages, Order, Currency Trading, Feedback, social profile, Poll et Browser Status.
- Les exemples fictifs de personnes, commandes, montants, événements et statistiques ne sont pas copiés. Les projets utilisent un tableau sémantique avec état vide ; les autres cartes indiquent la source manquante. Aucune mutation ou API fictive n’est créée.

## Validation

- `ui-kit-migration.test.mjs` vérifie les deux sources, les sections et les états vides cible : 2/2 PASS.
- Suite complète 157/157, lint et build de production : PASS.
- Le statut visuel demeure pending jusqu’à comparaison navigateur aux six largeurs.
