# MIG-193 - second panel Apex Bubble avec les factures reelles

## Correspondance source -> cible

- Source : `TEMPLATE/gull/html/src/charts.apexBubbleCharts.html` et `TEMPLATE/gull/html/src/assets/js/apexBubbleChart.script.js`, panneaux Simple Bubble et 3D Bubble Chart.
- La source JavaScript genere quatre series fictives d'equipes ou de produits avec des dates, valeurs et rayons aleatoires.
- Cible : `/charts/apex-bubble`, `ApexChartPage.jsx` et `PaidInvoiceBubbleChart.jsx`.
- Source metier : factures payees du proprietaire connecte, groupees par jour UTC; la date, le montant total et le nombre de factures alimentent les axes et le rayon.

## Lot

- Les panneaux Simple et 3D utilisent chacun les agregats proprietaire-scopes de MIG-152.
- Le second panneau reprend la meme serie de factures avec un remplissage radial en degrade pour l'effet de profondeur; aucune equipe, gamme de produits ou identite fictive n'est reprise.
- Les valeurs exactes restent dans un tableau accessible et les points SVG exposent leur detail au survol.

## Validation

- `node --test apex-html-migration.test.mjs invoice-bubble-chart.test.mjs` : PASS, 3/3.
- `npm.cmd test` : PASS, 209/209.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- La revue navigateur initiale a echoue avant l'acces a la route : le conteneur PostgreSQL etait sain, mais son port `5432` n'etait pas publie sur l'hote. Le binding `127.0.0.1:5432:5432` a ete reapplique le 2026-11-09; Prisma confirme que les huit migrations sont appliquees. La validation responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px reste a faire.

## Statut

PARTIAL : les deux panneaux sont connectes a des donnees de facture proprietaire; la validation globale et la revue visuelle responsive restent ouvertes.
