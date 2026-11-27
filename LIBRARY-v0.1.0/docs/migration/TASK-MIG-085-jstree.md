# MIG-085 — exemples d’arborescence

## Correspondance

- Source : `TEMPLATE/gull/html/src/layout3/jsTree.html`.
- Cible : `/uikits/tree` (`apps/web/app/(protected)/uikits/tree/page.js`, `apps/web/components/uikit/TreeShowcase.jsx`).

## Résultat et limites

- L’exemple HTML Gull est repris avec boutons natifs de développement/réduction et sélection locale au clavier.
- Les formats intégrés/JSON sont expliqués avec le modèle neutre `Root node` et ses deux enfants; aucun runtime jsTree/jQuery n’est repris.
- Les exemples AJAX et lazy loading affichent clairement qu’aucun fournisseur n’est connecté et n’émettent aucune requête.
- La sélection d’un nœud est testable localement; les callbacks distants et les données source non fournies restent différés.
- La route est protégée et ajoutée à la navigation UI Kits.

## Validation

- Test ciblé (`node --test apps/web/layout3-special-pages.test.mjs`) : PASS, 2/2.
- Tests web complets (`npm.cmd test`) : PASS, 171/171; lint : PASS; build : PASS, 115 routes générées; `git diff --check` : PASS.
- Revue visuelle responsive : en attente.

## Statut

PARTIAL jusqu’aux contrôles globaux et à la revue visuelle; seules les interactions locales sûres sont actives.
