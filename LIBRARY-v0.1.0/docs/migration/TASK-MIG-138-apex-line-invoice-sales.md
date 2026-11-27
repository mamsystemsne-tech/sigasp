# MIG-138 — factures mensuelles dans le graphique Apex linéaire

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexLineCharts.html`, premier panneau « Basic line chart · Product Trends by Month ».
- Cible : `/charts/apex-line`, `apps/web/app/(protected)/charts/apex-line/page.js`.
- Source métier : factures `paid` du propriétaire authentifié, agrégées par mois d'émission.

## Lot

- Le premier panneau devient une courbe mensuelle de factures réelles. Les données produits de la source Gull ne sont pas déduites des factures.
- L'image SVG est décrite par un libellé accessible; une table écran-lecteur donne le montant et le nombre de factures par mois.
- Les sept autres séries et interactions Apex nécessitent des contrats dédiés (météo, marché, social, trafic, temps réel, etc.) et restent vides.

## Validation

- Tests ciblés : PASS, 7/7; suite complète : PASS, 190/190; lint : PASS; build de production : PASS, 116 routes.
- Revue visuelle authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : seule la série de factures est reliée à des données; les sept autres séries et la revue visuelle restent en attente.
