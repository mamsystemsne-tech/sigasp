# V041 — TEMPLATE CLEANING + SIGASP FRONTEND INTEGRATION

## Objectif
Transformer `TEMPLATE.zip` en une base frontend exploitable pour SIGASP, tout en conservant le socle Next.js/React/JSX, MUI, Tailwind et l'AppShell Gull.

## Décisions
- `apps/web` devient la base frontend principale.
- `apps/api` de V040 est conservée comme base métier et intégration.
- Les répertoires Gull d'origine sont isolés sous `sources/gull-reference/`.
- Les scripts JavaScript legacy Gull ne sont pas chargés comme runtime.
- Les archives imbriquées, `.env` et `debug.log` sont exclus du livrable.
- Le frontend SIGASP est ajouté sous `/sigasp`.
- La navigation, le Sidebar, Topbar, Customizer et les design tokens du template sont réutilisés.
- La couche mobile native et Electron restent des applications dédiées et ne sont pas remplacées par la responsive web.

## Périmètre frontend V041
- `/sigasp`
- `/sigasp/achats/demandes`
- `/sigasp/achats/commandes`
- `/sigasp/stocks`
- `/sigasp/stocks/receptions`
- `/sigasp/stocks/inventaire`
- `/sigasp/stocks/cump`
- `/sigasp/finance`
- `/sigasp/audit`

## Nettoyage
- suppression de `apps/web/.env` s'il existait dans la source
- suppression de `debug.log`
- suppression des archives imbriquées
- suppression de `apps/web/public/gull-assets/js/`
- conservation des assets visuels/fonts nécessaires au rendu

## Release gate
V041 est **INTEGRATION READY — DYNAMIC VALIDATION REQUIRED** tant que `npm ci`, build, tests, E2E/a11y et validation Docker n'ont pas été exécutés sur l'environnement cible.
