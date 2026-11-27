# MIG-127 - variantes Bootstrap en pilules et largeur répartie

## Correspondance

- Source : `TEMPLATE/gull/html/src/bootstrap-tab.html`, sections « Pills », « Pill Icon Tabs » et « Adjusted Pills », ainsi que « Adjusted Tabs » (`nav-fill`).
- Cible : `/uikits/bootstrap-tabs`, `apps/web/components/uikit/TabsShowcase.jsx`.
- Tests et suivi : `apps/web/tabs-html-migration.test.mjs`, `docs/migration/route-matrix.json`.

## Écart et changement

- La page cible n’exposait pas les variantes Bootstrap en pilules, les pilules avec icônes ni les onglets/pilules à largeur répartie.
- Ces exemples disposent maintenant de groupes autonomes. Les variantes pill utilisent une forme arrondie; les variantes ajustées répartissent les onglets sur la largeur disponible.
- Les exemples avec menus conservent les actions, le panneau local et l’onglet désactivé non activable. Les glyphes Gull sont adaptés en composants Lucide décoratifs.
- Le panneau reste neutre et ne reprend aucun texte Lorem Ipsum comme contenu produit.

## Validation

- Test ciblé `node --test tabs-html-migration.test.mjs` : PASS, 1/1.
- Suite `npm.cmd test` : PASS, 179/179.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Validation JSON de la matrice et `git diff --check` : PASS.
- Revue navigateur clavier et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.

## Statut

PARTIAL jusqu’aux contrôles et à la revue visuelle réelle.
