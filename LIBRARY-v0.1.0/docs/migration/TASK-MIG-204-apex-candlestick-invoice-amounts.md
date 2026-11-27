# MIG-204 - chandeliers des montants de factures

## Correspondance source vers cible

- Route Gull : `TEMPLATE/gull/html/src/charts.apexCandleStickCharts.html` → `/charts/apex-candlestick`.
- Variantes contrôlées : `layout1`, `layout2`, `layout3` et `layout4`; chacune expose un unique panneau `Basic Candle Stick`.
- Source de démonstration : `TEMPLATE/gull/html/src/assets/js/apexCandleStickChart.script.js` contient des prix et horodatages d’exemple, exclus du runtime LIBRARY.
- Cible : `apps/web/app/(protected)/charts/apex-candlestick/page.js` et le composant partagé Apex.

## Données et comportement

- Chaque chandelle résume, pour un jour UTC, les montants des factures créées par le propriétaire de la session : première valeur en ouverture, maximum, minimum, dernière valeur en clôture.
- La fenêtre affiche les 30 derniers jours UTC. Le statut n’est pas un filtre : la visualisation représente les montants facturés, pas uniquement les paiements encaissés.
- Les calculs se font en centimes entiers. Les données sont lues par Prisma avec le `ownerId` de la session serveur et les champs nécessaires seulement.
- Le graphique est explicitement nommé « montants des factures »; il ne prétend pas représenter un prix d’action. Un tableau accessible présente la date, le nombre de factures et les quatre valeurs OHLC. L’état vide précise la période.
- Aucun asset n’est requis; le rendu SVG n’ajoute pas de runtime ApexCharts ni de donnée Gull fictive.

## Vérification et statut

- Tests ciblés : PASS, 4/4; suite web : PASS, 228/228; ESLint : PASS; build production : PASS, 116 routes.
- Le scénario Playwright authentifié a vérifié le panneau, le SVG, le tableau accessible et l’absence de débordement à 360, 390, 768, 1024, 1440 et 1920 px. Les assertions sont PASS, 1/1; le runner Windows est resté actif après ce résultat et a dû être arrêté, donc son code de sortie est PARTIAL. Le test utilise le Chromium 1.64 déjà en cache avec Playwright 1.65.
- Le contrôle mobile a révélé et corrigé le libellé d’en-tête qui débordait ainsi que la table SR-only qui élargissait le document. Les factures temporaires E2E ont été supprimées; le contrôle en base ne trouve aucun numéro de test résiduel.
- Revue visuelle manuelle contre les cinq sources Gull : encore requise; statut PARTIAL jusqu’à cette revue.
- Correspondance explicite maintenue dans `docs/migration/route-matrix.json`.
