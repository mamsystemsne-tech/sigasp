# MIG-211 — fidélité des couleurs du thème Gull

## Correspondance

- Source principale : `TEMPLATE/gull/html/src/b4.colors.html`.
- Valeurs de thème : `TEMPLATE/gull/html/src/assets/styles/css/themes/lite-purple.min.css`.
- Références complémentaires : `TEMPLATE/gull/html/src/colors-example.html` et ses éditions `layout1` à `layout4`.
- Cible : `/uikits/colors`, rendue par `apps/web/components/uikit/BootstrapReferencePage.jsx`.

## Contenu porté

- Dix exemples de texte (`primary`, `secondary`, `success`, `danger`, `warning`, `info`, `light`, `dark`, `muted`, `white`) et dix liens correspondants.
- Neuf aplats de fond avec leur couleur de texte contrastée, suivant les valeurs du thème `lite-purple` de Gull plutôt que les valeurs Bootstrap par défaut.
- Conservation des dix palettes Gull et de leurs neuf niveaux 100–900.
- Liens d’exemple gardant l’utilisateur sur la page; focus visible au clavier. Les exemples restent statiques.

## Validation

- Test ciblé `node --test apps/web/bootstrap-reference-migration.test.mjs` : PASS, 1/1; la source HTML, les valeurs CSS du thème et les exemples cible sont vérifiés.
- Suite `npm.cmd test` : PASS, 232/232, après synchronisation des compteurs de matrice; ESLint et build de production (117 routes) : PASS.
- Playwright Chromium authentifié : revue de la route avec la passe responsive des routes ouvertes, contenu et couleurs calculées vérifiés aux six largeurs; aucun débordement. Captures Gull/cible à 360 et 1440 px inspectées.
- Le runner Windows reste actif après `ok 1` et a été interrompu; son code de sortie est PARTIAL. Les assertions Playwright ont toutes réussi.

## Limites et statut

- Les variantes complètes du shell Gull `layout1`/`layout2`/`layout3`/`layout4` ne sont pas toutes comparées visuellement. Le statut reste `migrated-partial-colors-layout-shell-review-pending` jusqu’à cette revue.
- Le comptage de routes hors `pending` inclut des statuts partiels et ne certifie pas ces routes complètes.
