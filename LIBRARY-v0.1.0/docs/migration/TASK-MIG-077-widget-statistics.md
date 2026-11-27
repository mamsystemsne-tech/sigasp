# MIG-077 — galerie des statistiques de widgets

## Correspondance

- Source : `TEMPLATE/gull/html/src/widgets-statistics.html` et `TEMPLATE/gull/html/src/assets/js/widgets-statistics.js`.
- Cible : `/widgets/statistics`, page protégée `apps/web/app/(protected)/widgets/statistics/page.js` et composant `apps/web/components/widgets/WidgetStatisticsPage.jsx`.
- La route est distincte des graphiques analytiques et des autres galeries `/widgets/*`.

## Sections et données

- Les familles sont regroupées en revenus/approbations, transactions/ventes, engagement, support/territoire.
- Chiffres financiers, volumes, pourcentages et séries de démonstration sont retirés. Aucun graphique ne simule une source métier.
- Les groupes sont rendus comme états vides accessibles jusqu’à raccordement d’une source fiable.

## Validation

- Tests ciblés (`node --test widget-statistics-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 165/165.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 112 routes générées.
- `git diff --check` : PASS; avertissements Git de conversion LF→CRLF sur des modifications préexistantes.
- Revue responsive visuelle : non effectuée.

## Statut

PARTIAL : provenance, familles et retrait des données fictives vérifiés ; comparaison visuelle en navigateur à effectuer.
