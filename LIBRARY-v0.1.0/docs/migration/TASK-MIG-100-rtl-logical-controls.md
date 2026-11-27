# MIG-100 - détails directionnels du shell RTL

## Correspondance

- Source : `TEMPLATE/gull/html/src/blank-rtl.html`, shell `layout-sidebar-large` avec `dir="rtl"`.
- Cible : shell partagé `apps/web/components/layout/AppShell.jsx`, exposé par la route protégée `/uikits/blank`.

## Changement

Les repères de notification, l'espacement de l'élément « À migrer » et l'alignement du bouton de déconnexion dans le menu du compte utilisent les bords logiques CSS. Ils suivent la direction du shell sans ancrage physique gauche/droite.

## Validation

- Test RTL ciblé (`node --test apps/web/layout-rtl-migration.test.mjs`) : PASS, 1/1.
- Suite web (`npm.cmd test --workspace @library/web`) : PASS, 174/174.
- Lint (`npm.cmd run lint --workspace @library/web`) : PASS.
- Build (`npm.cmd run build --workspace @library/web`) : PASS, 115 routes.
- JSON de la matrice et `git diff --check` : PASS.
- Revue clavier et visuelle authentifiée aux six largeurs : indisponible ici (aucun navigateur de test ni connecteur navigateur installé). Statut `PARTIAL` jusqu'à cette revue.
