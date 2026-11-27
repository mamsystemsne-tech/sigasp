# MIG-196 - comptes recents dans New Users du Dashboard V2

## Correspondance source -> cible

- Sources Gull : `TEMPLATE/gull/html/src/dashboard.v2.html`, `layout1/dashboard2.html`, `layout2/dashboard2.html` et `layout4/dashboard2.html`, pour le panneau `New Users`.
- Les quatre variantes contiennent une table de comptes de demonstration avec colonnes nom, avatar, e-mail, statut et actions; elles affichent aussi une tuile `New Users` avec la valeur statique `21`.
- Cible : `/dashboard/v2`, `apps/web/app/(protected)/dashboard/v2/page.js`, partageant `apps/web/components/dashboard/AdminRecentUsersTable.jsx` et le service `apps/web/lib/users/admin-users.js` avec V4.
- Donnees : six comptes les plus recents au maximum, lus seulement pour une session serveur `ADMIN` active. Champs selectionnes : identifiant, nom, e-mail, role, etat actif et date de creation. Aucun asset ou avatar n'est disponible dans le modele User.

## Lot

- La table affiche les champs de compte persistants et la date UTC; elle ne propose pas les controles d'ajout, edition ou suppression inertes de Gull.
- Le service refuse les sessions qui ne sont pas ADMIN actives avant l'acces global a la table User. Il ne selectionne aucun hash de mot de passe.
- La tuile New Users reste sans nombre : le `21` de Gull n'a pas de periode ni de definition metier documentee, et le total des six lignes affichees ne serait pas une mesure equivalente.
- Le composant partage expose un etat reserve aux admins et une table a defilement horizontal pour les ecrans etroits.

## Validation

- Sources HTML et layouts 1, 2 et 4 : presence des sections `New Users` et `user_table`, verifiee par le test cible.
- `node --test dashboard-v4-users.test.mjs dashboard-versions-migration.test.mjs` : PASS, 10/10.
- `npm.cmd test` : PASS, 211/211.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- La revue navigateur authentifiee et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px reste a executer.

## Statut

PARTIAL : le panneau est relie a la source User avec controle ADMIN serveur; les autres mesures V2 et la revue visuelle restent ouvertes.
