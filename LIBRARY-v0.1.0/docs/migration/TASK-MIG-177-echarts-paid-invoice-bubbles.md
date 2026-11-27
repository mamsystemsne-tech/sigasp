# MIG-177 - bulles de factures payees dans ECharts

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.echarts.html`, panneau Bulles.
- Cible : `/charts/echarts`, `LegacyChartPage.jsx` et `PaidInvoiceBubbleChart.jsx`.
- Source metier : factures payees du proprietaire authentifie, regroupees par date UTC d emission.

## Lot

- L axe horizontal represente la date, l axe vertical le montant paye agrege et le rayon le nombre de factures.
- Le tableau accessible reprend les valeurs exactes; aucune donnee client n est selectionnee.
- Cinq panneaux ECharts restent a traiter faute de contrats adaptes ou d interactions documentees.

## Validation

- Tests cibles : PASS, 3/3 (`other-chart-html-migration.test.mjs`, `invoice-bubble-chart.test.mjs`).
- Suite complete : PASS, 201/201; ESLint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : douze panneaux ECharts sur dix-sept utilisent des donnees reelles; la revue visuelle reste a faire.
