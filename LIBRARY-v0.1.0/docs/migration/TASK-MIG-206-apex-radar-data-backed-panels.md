# MIG-206 — panneaux Apex Radar reliés aux factures

## Correspondance et périmètre

- `TEMPLATE/gull/html/src/charts.apexRadarCharts.html` → `/charts/apex-radar`.
- Les variantes Gull `layout1`, `layout2`, `layout3` et `layout4` contiennent les mêmes trois panneaux; leur présence et leur correspondance sont couvertes par le test de structure.
- Les trois panneaux LIBRARY utilisent les factures du compte connecté : nombres annuels par statut, nombres par statut et trimestre, puis montants des factures payées par trimestre.
- Le bouton Gull `Update` remplace les séries par des nombres aléatoires. Il est omis, ainsi que les valeurs de démonstration. Chaque graphique expose son tableau de données accessible.

## Écart visuel corrigé

La comparaison des captures à 1440 px a révélé que les tableaux côte à côte comprimaient les radars à environ la moitié de la largeur disponible. Les trois composants affichent maintenant un radar carré agrandi, puis son tableau sous le graphique. La capture à 360 px confirme que les cartes et tableaux restent lisibles sans débordement.

La revue manuelle porte sur les trois panneaux du document Gull principal et la cible aux largeurs 360 et 1440 px. Les cinq variantes source ont été comparées structurellement, mais leurs shells complets et les quatre autres rendus de layout ne sont pas visuellement validés. Le statut reste donc partiel.

## Vérification

- Tests de structure Gull : 4/4 PASS; les cinq éditions contiennent les mêmes trois panneaux.
- ESLint : PASS. Suite web : 232/232 PASS. Build de production : PASS, 117 routes.
- Parcours Playwright authentifié Chromium : assertions 1/1 OK, six largeurs (360, 390, 768, 1024, 1440, 1920), trois tableaux, absence de débordement. Captures cible et source inspectées à 360 et 1440 px après correction.
- Le runner Windows ne s’est pas terminé après `ok 1` et a été interrompu; son code final est PARTIAL. Vérification PostgreSQL après le parcours : aucune facture E2E `E2E-RADAR-*` restante.

## Fichiers cibles

- `apps/web/app/(protected)/charts/apex-radar/page.js`
- `apps/web/components/charts/InvoiceStatusRadarChart.jsx`
- `apps/web/components/charts/InvoiceQuarterlyStatusRadarChart.jsx`
- `apps/web/components/charts/QuarterlyInvoiceSalesRadarChart.jsx`
- `apps/web/tests/e2e/apex-radar.spec.js`
