# MIG-147 - produits reels sur Dashboard V3

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/dashboard.v3.html`, deux panneaux Product featured.
- Contrat historique : `TEMPLATE/apps/api/src/modules/dashboard/dashboard.module.js` retourne les produits owner-scoped de V2 et V3.
- Cible : `/dashboard/v3`, `apps/web/app/(protected)/dashboard/v3/page.js`, service `lib/products/data.js`.

## Lot

- Deux cartes distinctes sont rendues : apercu avec description et liste compacte du catalogue.
- Le serveur choisit les deux produits recents du proprietaire authentifie; chaque entree pointe vers sa fiche owner-scoped.
- Le nom du panneau Gull est remplace par un libelle honnete. Pas de prix, de statut ? best seller ? ni de valeur de ventes sans contrat de commande.

## Validation

- Tests cibles : PASS, 7/7 (`dashboard-v3-tasks.test.mjs`, `product-pages-migration.test.mjs`); suite complete : PASS, 196/196; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : les deux panneaux utilisent des produits reels du compte; les autres indicateurs V3 et la revue visuelle restent ouverts.
