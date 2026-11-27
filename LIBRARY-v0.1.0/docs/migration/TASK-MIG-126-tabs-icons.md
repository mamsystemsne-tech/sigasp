# MIG-126 - icônes des onglets Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/tabs.html`, « Basic Tab With Icon » et « Basic Tab With pill » (`i-Home1`).
- Cible : `/uikits/tabs`, `apps/web/components/uikit/TabsShowcase.jsx`.
- Tests et suivi : `apps/web/tabs-html-migration.test.mjs`, `docs/migration/route-matrix.json`.

## Écart et changement

- Les groupes avec icônes et en pilules étaient rendus sans glyphe.
- Les deux variantes affichent maintenant l’icône Lucide `Home`, correspondant au glyph Gull `i-Home1`; elle est décorative et masquée aux lecteurs d’écran puisque le libellé du tab fournit son nom.
- Aucun asset Gull ni police d’icônes du runtime historique n’est ajouté.

## Validation

- Test ciblé `node --test tabs-html-migration.test.mjs` : PASS, 1/1.
- Suite `npm.cmd test` : PASS, 179/179.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Validation JSON de la matrice et `git diff --check` : PASS.
- Revue navigateur visuelle et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.

## Statut

PARTIAL jusqu’aux contrôles et à la revue visuelle réelle.
