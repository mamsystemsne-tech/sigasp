# MIG-144 - ventes mensuelles dans le graphique Toast UI

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.toastUi.html`, panneau des barres simples.
- Cible : `/charts/toast-ui`, `apps/web/app/(protected)/charts/toast-ui/page.js` et `LegacyChartPage.jsx`.
- Source metier : factures payees du proprietaire authentifie, regroupees par mois d'emission de l'annee UTC courante.

## Lot

- Le premier panneau utilise des colonnes mensuelles et le composant accessible partage. Le second panneau reste vide faute de source pour les valeurs negatives.
- La requete serveur partage l'agregation owner-scoped des factures et calcule les montants en centimes.

## Validation

- Tests cibles : PASS, 3/3 (`other-chart-html-migration.test.mjs`, `dashboard-v1-sales.test.mjs`); suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : une serie sur deux utilise des factures reelles; la serie de valeurs negatives et la revue visuelle restent a valider ou a couvrir par un contrat metier.
