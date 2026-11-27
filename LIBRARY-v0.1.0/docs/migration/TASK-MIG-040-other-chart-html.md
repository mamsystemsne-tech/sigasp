# TASK-MIG-040 — Chart.js, ECharts et Toast UI depuis Gull HTML

## Correspondance source → cible

| Source HTML Gull | Route protégée LIBRARY | Panneaux |
|---|---|---:|
| `TEMPLATE/gull/html/src/charts.chartsjs.html` | `/charts/chartjs` | 10 |
| `TEMPLATE/gull/html/src/charts.echarts.html` | `/charts/echarts` | 17 |
| `TEMPLATE/gull/html/src/charts.toastUi.html` | `/charts/toast-ui` | 2 |

## Migration et limites

- Chaque écran conserve sa route et son inventaire de panneaux ; un composant partagé gère uniquement le cadre et l’état sans données.
- Les jeux aléatoires et démonstrations (ventes, revenus, pays, jauge) ne sont pas montrés comme des données métier. Les dépendances Chart.js, ECharts, Toast UI, jQuery et les scripts Gull ne sont pas importés.
- La matrice est étendue à 69 routes distinctes. La source HTML Gull contient d’autres pages non encore rapprochées d’une route ; ce nombre ne représente pas l’achèvement de tout le catalogue HTML.

## Validation

- `node --test apps/web/other-chart-html-migration.test.mjs apps/web/legacy-route-aliases.test.mjs` : **PASS**, 7/7 ; teste les sources, routes, cibles et nombres de panneaux.
- `npm test` : **PASS**, 138/138 ; `npm run lint` et `git diff --check` : **PASS**.
- Build Docker avec les 69 routes et Prisma/OpenSSL : **PASS** ; HEALTHCHECK interne `/api/health` : **PASS**.
- Vérification authentifiée responsive (360, 390, 768, 1024, 1440, 1920 px) : non effectuée ; aucune parité visuelle revendiquée.

## Statut

`PARTIAL — les trois écrans et leurs structures propres sont migrés ; séries, interactions chart et validation visuelle attendent contrats et revue.`
