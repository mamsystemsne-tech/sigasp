# MIG-070 — galerie de styles de tableaux

## Correspondance

- Source : `TEMPLATE/gull/html/src/tables.html`, page « Table » avec 18 variantes de présentation.
- Nouvelle route distincte `/tables/styles`, composant `apps/web/components/tables/TableStylesPage.jsx` ; `/tables` existante reste la page de données tabulaires.
- La cible couvre les variantes clair/sombre, rayures, bordures, survol, compacité, classes contextuelles, légende et débordement responsive. Les colonnes restent sémantiques ; les lignes de produits/commandes fictives sont remplacées par un état vide.
- La navigation ajoute « Styles de tableaux » au groupe Tables. La page demeure protégée par le layout serveur.

## Validation

- `table-styles-migration.test.mjs` et `legacy-route-aliases.test.mjs` : 7/7 PASS.
- Suite complète 158/158, lint et build de production : PASS après la création de route.
- Validation visuelle responsive à 360, 390, 768, 1024, 1440 et 1920 px encore requise.
