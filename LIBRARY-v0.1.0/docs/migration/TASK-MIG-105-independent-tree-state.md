# MIG-105 - états séparés des arbres de démonstration

## Correspondance

- Source : `TEMPLATE/gull/html/src/layout3/jsTree.html`, démos HTML, inline data et interaction/events.
- Cible : `/uikits/tree`, `apps/web/components/uikit/TreeShowcase.jsx`.

## Changement

Les arbres HTML et inline conservent chacun leur sélection indépendante. Le bouton de la démo Interaction and events agit uniquement sur l’arbre HTML. Les démos AJAX et lazy loading restent sans fournisseur configuré et n’envoient pas de requêtes.

## Validation

- Test ciblé jsTree : PASS, 2/2.
- Suite web : PASS, 174/174.
- Lint : PASS.
- Build : PASS, 115 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue navigateur visuelle/clavier : non effectuée dans ce lot; statut `PARTIAL` jusqu’à cette revue.
