# TASK-MIG-039 — Écrans ApexCharts HTML Gull supplémentaires

## Lot et correspondance source → cible

Les dix pages HTML ApexCharts qui n’étaient pas encore dans la matrice ont chacune une route LIBRARY distincte. Les deux routes déjà présentes (`/charts/apex-line` et `/charts/apex-radar`) restent suivies par MIG-012 et MIG-013.

| Source Gull HTML | Route cible | Panneaux repris |
|---|---|---:|
| `TEMPLATE/gull/html/src/charts.apexAreaCharts.html` | `/charts/apex-area` | 6 |
| `TEMPLATE/gull/html/src/charts.apexBarCharts.html` | `/charts/apex-bar` | 6 |
| `TEMPLATE/gull/html/src/charts.apexBubbleCharts.html` | `/charts/apex-bubble` | 2 |
| `TEMPLATE/gull/html/src/charts.apexCandleStickCharts.html` | `/charts/apex-candlestick` | 1 |
| `TEMPLATE/gull/html/src/charts.apexColumnCharts.html` | `/charts/apex-column` | 5 |
| `TEMPLATE/gull/html/src/charts.apexMixCharts.html` | `/charts/apex-mix` | 4 |
| `TEMPLATE/gull/html/src/charts.apexPieDonutCharts.html` | `/charts/apex-pie-donut` | 6 |
| `TEMPLATE/gull/html/src/charts.apexRadialBarCharts.html` | `/charts/apex-radial-bar` | 7 |
| `TEMPLATE/gull/html/src/charts.apexScatterCharts.html` | `/charts/apex-scatter` | 2 |
| `TEMPLATE/gull/html/src/charts.apexSparklineCharts.html` | `/charts/apex-sparkline` | 11 |

## Migration

- Chaque route reste protégée par le layout serveur et possède sa propre métadonnée, configuration et entrée de navigation ; le composant partagé ne fusionne pas les écrans ni leurs inventaires de panneaux.
- Les états vides conservent la structure et le nombre de panneaux, avec une grille adaptée à la référence ; aucune série aléatoire ou donnée métier fictive n’est rendue.
- Les scripts historiques, ApexCharts et jQuery ne sont pas importés. Les commandes de fenêtre temporelle commentées dans la source Area ne sont pas présentées comme des commandes actives.
- La matrice suit maintenant 66 routes, 66 structurellement migrées, 0 en cours et 0 en attente déclarée. Les dix routes de ce lot restent partielles tant qu’un contrat de données chart n’existe pas.

## Validation

- `node --test apps/web/apex-html-migration.test.mjs apps/web/legacy-route-aliases.test.mjs` : **PASS**, 7/7 ; `npm test` après MIG-039/040 : **PASS**, 138/138 ; `npm run lint` et `git diff --check` : **PASS**.
- Build Docker final : **PASS**, compilation Next des 69 routes ; génération Prisma sans avertissement OpenSSL. Le HEALTHCHECK de l’image finale atteint `/api/health` : **PASS** avec configuration factice.
- Le build Next lancé dans le workspace partagé a été interrompu après chargement de la configuration pour préserver le serveur de développement et son répertoire `.next` ; le build Docker isolé est la preuve de build retenue.
- Vérification responsive navigateur authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : non effectuée ; ne pas déclarer de parité visuelle.

## Statut

`PARTIAL — dix écrans distincts et leurs structures sont représentés ; aucune série chart métier, interaction de bibliothèque ou parité visuelle n’est revendiquée.`
