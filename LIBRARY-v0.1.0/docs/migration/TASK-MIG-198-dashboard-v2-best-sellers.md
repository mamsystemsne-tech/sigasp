# MIG-198 - onglets Latest et Month de Best Sellers du Dashboard V2

## Correspondance source -> cible

- Sources Gull : `TEMPLATE/gull/html/src/dashboard.v2.html`, `layout1/dashboard2.html`, `layout2/dashboard2.html` et `layout4/dashboard2.html`, panneau `Best Sellers` avec onglets `Latest` et `Month`.
- Les listes Gull contiennent des noms, auteurs, images, volumes de ventes et votes de demonstration; LIBRARY ne possede pas de modele de produit lie aux ventes ni de champ auteur ou votes.
- Cible : `/dashboard/v2`, `apps/web/app/(protected)/dashboard/v2/page.js`, `apps/web/lib/dashboard/invoice-item-highlights.js`, `invoice-item-ranking-query.js` et `apps/web/components/dashboard/BestSellersTabs.jsx`.
- Contrat reel : les descriptions, quantites et totaux des lignes de facture validees. L'onglet Latest presente les lignes issues des six factures payees recentes; Month classe les descriptions de lignes des factures payees du mois UTC courant par montant total.

## Lot

- L'acces aux deux ensembles est limite cote serveur a l'identifiant de la session courante. Le classement mensuel utilise Prisma `$queryRaw` avec parametres de proprietaire et de dates, agregation JSONB cote PostgreSQL et limite de six resultats.
- Les valeurs JSONB de ligne sont filtrees par type avant conversion numerique; les lignes sans description, quantite ou total utilisable sont exclues. Le schema d'entree facture valide deja la description et la quantite.
- Les onglets sont interactifs et utilisables avec fleches gauche/droite, exposent `tablist`, `tab`, `tabpanel`, `aria-selected` et un focus visible.
- Les noms d'auteurs, images de produits, votes et faux nombres de vente Gull ne sont pas reutilises. Le contenu est presente comme lignes d'articles factures, pas comme entites produits du catalogue.

## Validation

- `node --test dashboard-v2-best-sellers.test.mjs dashboard-v2-invoices.test.mjs dashboard-v4-users.test.mjs dashboard-versions-migration.test.mjs` : PASS, 14/14.
- Requete de classement mensuel executee contre PostgreSQL local avec identifiant proprietaire inexistant : PASS, 0 ligne; syntaxe et forme de resultat validees sans lire de compte reel.
- `npm.cmd test` : PASS, 215/215.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Revue visuelle authentifiee responsive : reste a effectuer; CUA n'a pas pu identifier avec certitude l'URL courante du navigateur Windows.

## Statut

PARTIAL : les deux onglets sont alimentes par des lignes de facture reelles et owner-scoped; la revue visuelle et d'autres donnees V2 restent ouvertes.
