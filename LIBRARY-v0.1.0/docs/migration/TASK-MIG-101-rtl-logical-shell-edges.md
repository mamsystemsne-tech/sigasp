# MIG-101 - ancrages logiques du shell RTL

## Correspondance

- Source : `TEMPLATE/gull/html/src/blank-rtl.html`, shell latéral et menu horizontal.
- Cible : shell partagé `apps/web/components/layout/AppShell.jsx`, route `/uikits/blank`.

## Changement

Les panneaux de menu s’alignent sur le bord logique de fin. Les barres latérales s’ancrent au début logique et utilisent une bordure de fin. La largeur réservée au contenu utilise le padding logique de début ou de fin selon la direction. La transformation de fermeture mobile reste directionnelle, car elle doit déplacer le panneau vers son côté hors écran.

## Validation

- Test RTL ciblé (`node --test apps/web/layout-rtl-migration.test.mjs`) : PASS, 1/1.
- Suite web (`npm.cmd test --workspace @library/web`) : PASS, 174/174.
- Lint (`npm.cmd run lint --workspace @library/web`) : PASS.
- Build (`npm.cmd run build --workspace @library/web`) : PASS, 115 routes.
- JSON de la matrice et `git diff --check` : PASS.
- Revue navigateur visuelle/clavier : indisponible dans l’environnement courant; statut `PARTIAL` jusqu’à cette revue.
