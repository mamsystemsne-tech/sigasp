# MIG-125 - menu des onglets Bootstrap

## Correspondance

- Source : `TEMPLATE/gull/html/src/bootstrap-tab.html`, sections « Adjusted Tabs » et « Pills » avec le menu d’actions.
- Cible : `/uikits/bootstrap-tabs`, `apps/web/components/uikit/TabsShowcase.jsx`.
- Tests et suivi : `apps/web/tabs-html-migration.test.mjs`, `docs/migration/route-matrix.json`.

## Écart et changement

- La variante Bootstrap cible affichait « Menu » comme un onglet ordinaire et n’offrait pas les choix du menu source.
- Le menu expose désormais « Action », « Autre action », « Autre option » et « Lien séparé ». Le choix d’une action est annoncé dans un statut local sans désélectionner l’onglet actif.
- L’onglet « Désactivé » reste non activable et exclu du parcours clavier. Le contenu demeure un exemple d’interface sans données métier.
- Le panneau reste correctement nommé par l’onglet actif.

## Validation

- Test ciblé `node --test tabs-html-migration.test.mjs` : PASS, 1/1.
- Suite `npm.cmd test` : PASS, 179/179.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Validation JSON de la matrice et `git diff --check` : PASS.
- Revue navigateur clavier et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.

## Statut

PARTIAL jusqu’à l’exécution des contrôles et à la revue navigateur.
