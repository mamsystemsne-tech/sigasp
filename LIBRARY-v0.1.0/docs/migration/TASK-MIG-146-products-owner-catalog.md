# MIG-146 - catalogue et fiche produit owner-scoped

## Correspondance

- Sources Gull : `product-list.html` et `product-detail.html`.
- References historiques de donnees : `TEMPLATE/apps/api/src/database/migrations/202609040001_products.js` et `TEMPLATE/apps/api/src/modules/dashboard/dashboard.module.js`.
- Cibles : `/products` et `/product/[id]`, plus le modele et la migration Prisma de la cible.

## Lot

- Ajout du modele Product dans Prisma avec owner, nom, categorie, description, photoPath et stockStatus; migration SQL avec cle etrangere cascade et index owner/date. Le ownerId est TEXT pour correspondre aux IDs CUID de la table User racine, plutot qu aux UUID de l ancien schema Knex.
- Le catalogue charge seulement les produits du proprietaire connecte. La fiche combine ID valide et ownerId dans la requete; ID mal forme ou produit appartenant a un autre compte renvoie 404.
- Le runtime n affiche ni les prix, ni les photos historiques de demonstration, ni les avis et actions d achat, car les contrats correspondants n existent pas.
- Les routes panier et checkout restent des ecrans distincts sans champs personnels, bancaires ni transaction simulee.

## Validation

- Test cible : PASS, 3/3 (`product-pages-migration.test.mjs`). Generation Prisma : PASS; suite complete : PASS, 195/195; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : liste et detail affichent les champs metier historiques reels par proprietaire; prix, medias valides, avis et achat restent sans contrat.
