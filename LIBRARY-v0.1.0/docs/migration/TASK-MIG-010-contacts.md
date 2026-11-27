# TASK-MIG-010 — Liste et création de contacts Gull vers LIBRARY

## Références et correspondances

- Source Gull migrée dans ce lot : `TEMPLATE/gull/html/src/contact-list.html` (liste et formulaire d’ajout)
- Écrans Gull distincts suivis après ce lot : `contact-detail.html` et `contact-page.html` (voir [TASK-MIG-011-contacts-views.md](./TASK-MIG-011-contacts-views.md))
- Contrat historique : `TEMPLATE/docs/API-CONTRACTS.md`, `GET/POST /contacts`
- Implémentation historique : `TEMPLATE/apps/api/src/modules/contacts/contacts.module.js` (référence uniquement)
- Cible protégée : `/contacts`
- API cible : `GET/POST /api/contacts`

## Fonctionnalités migrées

- Liste réelle des contacts de l’utilisateur connecté, triée par nom.
- Recherche par nom/e-mail, filtre par statut et pagination serveur.
- Ajout d’un contact avec nom, e-mail facultatif et statut explicite.
- Persistance PostgreSQL avec contrainte de statut et suppression en cascade du propriétaire.
- Authentification, validation Zod, contrôle d’origine sur la mutation, réponses sans cache et isolation du propriétaire.
- Navigation activée et états de chargement, erreur et liste vide accessibles.

Les statuts `online`, `offline` et `away` sont enregistrés comme valeurs choisies au moment de l’ajout ; aucun statut de présence n’est déduit ou simulé. Les lignes de démonstration Gull ne sont pas copiées. Le téléphone, le rôle, l’âge, le salaire, les avatars et les actions non définies par le contrat ne sont pas présentés comme des données disponibles.

## Écarts par rapport à Gull

- Cette étape couvre uniquement la liste et l’ajout. Le détail et la grille sont suivis dans un lot distinct pour conserver une correspondance de route par écran.
- Le formulaire est affiché dans un panneau repliable accessible plutôt que dans la modale Bootstrap historique.
- Le contrat historique ne fournit pas de modification ni suppression de contact ; ces opérations ne sont pas exposées.

## Validation

- `npm test` : **PASS**, 47 tests, 0 échec.
- `npm run lint` : **PASS**.
- `npm run db:generate` et `npm run db:migrate` : **PASS** ; migration `20261020002000_contacts` appliquée à PostgreSQL local.
- `npm run test:contacts-integration` : **PASS** — authentification, refus d’origine non approuvée, validation, ajout, filtres, recherche et isolation des comptes ; comptes et contacts temporaires supprimés.
- Parcours navigateur authentifié : **PASS** — ajout d’un contact puis présence confirmée après rechargement.
- Responsive navigateur : **PASS**, aucun débordement horizontal aux largeurs 360, 390, 768, 1024, 1440 et 1920 px.
- `npm run build` : **PASS**, route `/contacts` générée en rendu serveur dynamique.

## Statut

`DONE`
