# MIG-197 - factures payees recentes dans Total Sales du Dashboard V2

## Correspondance source -> cible

- Sources Gull : `TEMPLATE/gull/html/src/dashboard.v2.html`, `layout1/dashboard2.html`, `layout2/dashboard2.html` et `layout4/dashboard2.html`, section `Total Sales` / table `sales_table`.
- Les variantes affichent des produits et des etats de livraison fictifs; aucun lien metier fiable ne rattache ces lignes aux produits ou au modele de facturation actuel.
- Cible : `/dashboard/v2`, `apps/web/app/(protected)/dashboard/v2/page.js`, `apps/web/lib/dashboard/recent-paid-invoices.js` et `apps/web/components/dashboard/RecentPaidInvoicesTable.jsx`.
- Donnees : six factures `paid` les plus recentes selon `issuedOn`, limitees au proprietaire de la session serveur. Colonnes : numero, client, date d'emission UTC, montant et statut.

## Lot

- La liste reprend uniquement les factures payees persistantes; les etats de livraison Gull ne sont pas assimiles aux statuts de facture.
- La selection Prisma est limitee aux champs affiches et a une limite de six lignes. Le montant Decimal est formate en USD.
- Le panneau reste distinct du compteur annuel `Total sales` et de la table des comptes `New Users`; aucune valeur de demonstration ou action de mutation n'est reprise.
- Le tableau est etiquete pour les technologies d'assistance et defile horizontalement sur petit ecran. Aucun asset Gull additionnel n'est requis.

## Validation

- `node --test dashboard-v2-invoices.test.mjs dashboard-v4-users.test.mjs dashboard-versions-migration.test.mjs` : PASS, 12/12.
- `npm.cmd test` : PASS, 213/213.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- La revue navigateur authentifiee et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px reste a effectuer. Le controle CUA n'a pas pu identifier avec assez de certitude l'URL courante du navigateur Windows et s'est arrete avant toute inspection; aucun visuel n'est declare valide.

## Statut

PARTIAL : le panneau est connecte aux factures payees owner-scoped; les autres donnees V2 et la revue visuelle restent ouvertes.
