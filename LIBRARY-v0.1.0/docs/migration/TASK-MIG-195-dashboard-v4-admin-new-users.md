# MIG-195 - comptes recents dans New Users du Dashboard V4

## Correspondance source -> cible

- Sources Gull : `TEMPLATE/gull/html/src/dashboard.v4.html`, `TEMPLATE/gull/html/src/layout1/dashboard4.html`, `TEMPLATE/gull/html/src/layout2/dashboard4.html` et `TEMPLATE/gull/html/src/layout4/dashboard4.html`, panneau `New Users`.
- La source montre des lignes fictives de nom, avatar, e-mail et statut avec des commandes d'action.
- Cible : `/dashboard/v4`, `apps/web/app/(protected)/dashboard/v4/page.js` et `apps/web/lib/users/admin-users.js`.
- Donnees : comptes recents du modele `User`; la session serveur doit avoir le role `ADMIN` et etre active. Les colonnes utilisent nom, e-mail, role, etat et `createdAt` UTC. Le modele ne fournit pas d'avatar.

## Lot

- Seul un administrateur verifie cote serveur peut obtenir les six comptes les plus recemment crees; un utilisateur standard ne recoit aucune ligne.
- La requete selectionne uniquement `id`, `name`, `email`, `role`, `isActive` et `createdAt`; aucun hash de mot de passe n'est lu.
- Les boutons d'action Gull sont omis faute de workflow de gestion des comptes dans ce panneau.
- Le contenu est place dans une table a defilement horizontal accessible aux ecrans etroits.

## Validation

- `node --test dashboard-versions-migration.test.mjs dashboard-v1-sales.test.mjs dashboard-v4-users.test.mjs` : PASS, 12/12.
- `npm.cmd test` : PASS, 211/211.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Le blocage PostgreSQL de la precedente revue a ete corrige le 2026-11-09 en republiant `127.0.0.1:5432:5432`; Prisma confirme que les huit migrations sont appliquees. La revue navigateur authentifiee et les six largeurs 360, 390, 768, 1024, 1440 et 1920 px restent a verifier.

## Statut

PARTIAL : la table des comptes est implementee avec une autorisation ADMIN cote serveur; les autres sources comptables V4 et la revue visuelle restent ouvertes.
