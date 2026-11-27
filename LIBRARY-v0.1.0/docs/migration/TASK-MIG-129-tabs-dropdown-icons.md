# MIG-129 - icônes des menus d’onglets Bootstrap

## Correspondance

- Source : `TEMPLATE/gull/html/src/bootstrap-tab.html`, déclencheurs des sections « Adjusted Tabs » (`i-Download`) et « Pill Icon Tabs » (`i-Gift-Box`).
- Cible : `/uikits/bootstrap-tabs`, `apps/web/components/uikit/TabsShowcase.jsx`.
- Tests et suivi : `apps/web/tabs-html-migration.test.mjs`, `docs/migration/route-matrix.json`.

## Écart et changement

- Les deux variantes Gull incluent une icône sur le déclencheur de menu, absente de la cible.
- Les déclencheurs d’onglets ajustés et de pilules avec icônes affichent maintenant respectivement Lucide `Download` et `Gift`; chaque icône reste décorative et masquée aux lecteurs d’écran.
- Les autres groupes conservent un déclencheur textuel simple.

## Validation

- Test ciblé `node --test tabs-html-migration.test.mjs` : PASS, 1/1.
- Suite `npm.cmd test` : PASS, 179/179.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Validation JSON de la matrice et `git diff --check` : PASS.
- Revue navigateur visuelle et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.

## Statut

PARTIAL jusqu’aux contrôles et à la revue visuelle réelle.
