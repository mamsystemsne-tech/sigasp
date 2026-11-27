# MIG-079 — équivalents d’icônes Font Awesome

## Correspondance

- Source : `TEMPLATE/gull/html/src/icon.fontawesome.html`.
- Cible : section « Correspondances Font Awesome vers Lucide » sur `/icons` (`apps/web/components/icons/IconCatalogPage.jsx`).
- Pas de nouvelle route : il s’agit du même type de catalogue que `/icons`.

## Résultat et limites

- La source présente environ 150 classes Font Awesome (solid, regular et brands).
- Dix-sept glyphes courants ont un équivalent sémantique visible dans Lucide ; l’appariement est indicatif et mentionné comme tel.
- La police, le CSS Font Awesome, les marques sans équivalent et les autres glyphes ne sont pas copiés. Pas de parité exhaustive annoncée.
- La matrice conserve le statut du catalogue Lucide ; cette attribution ajoute une provenance et une section partielle.

## Validation

- Tests ciblés (`node --test fontawesome-migration.test.mjs icons-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 9/9.
- Suite web (`npm.cmd test`) : PASS, 167/167.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 113 routes générées.
- `git diff --check` : PASS; avertissements Git de conversion LF→CRLF sur des modifications préexistantes.
- Aucun asset Font Awesome n’est copié ; revue visuelle des correspondances à effectuer.

## Statut

PARTIAL : provenance et équivalents partiels sont couverts par tests ; comparaison visuelle du catalogue à faire.
