# MIG-099 - contenu variable des modales Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/modals.html`, section « Varying modal content » et ses trois déclencheurs.
- Cible : `/uikits/modals`, `apps/web/components/uikit/ModalsPage.jsx`.
- Route référencée dans `docs/migration/route-matrix.json`.

## Changement

La page contient trois déclencheurs distincts qui ouvrent le même dialogue et transmettent chacun une option neutre (A, B ou C). Le dialogue rend visible l'option reçue. Les noms de destinataires de la référence Gull ne sont pas réutilisés. Les champs restent locaux et aucune donnée n'est persistée.

## Validation

- Test ciblé (`node --test apps/web/ui-kit-badges-modals-rating.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test --workspace @library/web`) : PASS, 174/174.
- Lint (`npm.cmd run lint --workspace @library/web`) : PASS.
- Build de production (`npm.cmd run build --workspace @library/web`) : PASS, 115 routes générées.
- JSON de la matrice et `git diff --check` : PASS.
- Revue visuelle authentifiée et responsive : non effectuée dans ce lot; statut `PARTIAL` jusqu'à validation navigateur.
