# MIG-212 — galerie d’affichage Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/b4.display.html`.
- Cible : `/uikits/display`, rendue par `apps/web/components/uikit/BootstrapReferencePage.jsx`.
- L’inventaire local ne contient pas d’édition layout1/2/3/4 distincte pour `b4.display.html`.

## Contenu porté

- Les deux cartes source sont reprises séparément : `Display` et `Display In Print`.
- Explications `Display Features` / `How it works`, démonstrations inline et block avec snippets, et les 12 couples de libellé/classe de visibilité responsive.
- Les neuf utilitaires d’impression ainsi que les trois exemples source de combinaison print/screen.
- Tableau avec en-têtes/caption accessibles, listes sémantiques et focus global géré par le shell protégé.

## Validation

- Test ciblé `node --test apps/web/bootstrap-reference-migration.test.mjs` : PASS, 1/1; test des 12 cas, des neuf utilitaires et du traçage source/cible.
- Suite `npm.cmd test` : PASS, 232/232; ESLint et build production (117 routes) : PASS.
- Playwright Chromium authentifié : la passe des 32 routes qui étaient validation-pending à son démarrage et les assertions Display ont réussi. Les six largeurs exigées sont sans overflow; la page cible et le contenu Gull ont été capturés puis inspectés à 360 et 1440 px.
- Le runner Windows ne termine pas après `ok 1`; la commande a été interrompue, sortie PARTIAL.

## Statut

La matrice marque `/uikits/display` `migrated-responsive-visual-validated-static-display`. Le contenu est statique; le lot ne prétend pas à une parité pixel-perfect générale du shell Gull.
