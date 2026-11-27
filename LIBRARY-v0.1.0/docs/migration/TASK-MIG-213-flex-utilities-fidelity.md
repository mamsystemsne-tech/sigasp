# MIG-213 — galerie flex Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/b4.flex.html`.
- Cible : `/uikits/flex`, rendue par `apps/web/components/uikit/BootstrapReferencePage.jsx`.
- La source Gull ne possède pas de variante `layout1`/`layout2`/`layout3`/`layout4` pour ce fichier.

## Contenu porté

- Contenants `d-flex` et `d-inline-flex` avec extraits de code.
- Dix classes responsives `.d-flex` / `.d-inline-flex`.
- Quatre démonstrations de direction (`row`, `row-reverse`, `column`, `column-reverse`) et 20 classes de direction responsives.
- Trois combinaisons screen/print; les listes, sections, noms de démos et extraits gardent une sémantique compréhensible.
- Les couleurs des items conservent le thème Gull; le texte des swatches vert et rouge est assombri afin de garder un contraste lisible.

## Validation

- Test ciblé `node --test apps/web/bootstrap-reference-migration.test.mjs` : PASS, 1/1; sources et comptes de classes vérifiés.
- Suite `npm.cmd test` : PASS, 232/232; ESLint et build production (117 routes) : PASS.
- Playwright Chromium authentifié : passe sur les 31 routes qui étaient validation-pending au démarrage, plus assertions Flex; pas d’overflow à 360, 390, 768, 1024, 1440 et 1920 px. Captures de la source et de la cible à 360/1440 inspectées.
- Le runner Windows est resté actif après `ok 1` et a été interrompu; sortie PARTIAL.

## Statut

La matrice marque `/uikits/flex` `migrated-responsive-visual-validated-static-flex`. Ce statut couvre le contenu statique, sans prétendre à la parité pixel-perfect du shell global.
