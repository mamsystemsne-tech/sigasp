# TASK-MIG-007 — Messagerie directe Gull vers LIBRARY

## Références et correspondances

- Source écran : `TEMPLATE/gull/html/src/chat.html`
- Référence de styles : `TEMPLATE/gull/html/src/assets/styles/sass/globals/views/_chat.scss`
- Contrat historique : `TEMPLATE/docs/API-CONTRACTS.md`, `GET/POST /chat/conversations/:peerId/messages`
- Ancien écran Next : `TEMPLATE/apps/web/features/chat/ChatPage.jsx` (référence de migration, ne pas importer au runtime)
- Cible : `/chat`, protégée côté serveur
- API cible : `GET /api/chat/contacts` et `GET/POST /api/chat/conversations/:peerId/messages`

## Fonctionnalités migrées

- Sélection/recherche des membres actifs, avec seuls leur identifiant et leur nom présentés à l’interface.
- Conversations directes persistées avec pagination et chargement des messages plus anciens.
- Envoi de messages texte, filtrage serveur par les deux participants, et refus des messages à soi-même ou à un compte absent/inactif.
- La conversation annonce les nouveaux messages avec une région accessible et défile jusqu’aux plus récents après chargement/envoi ; charger l’historique précédent préserve la position de lecture.
- Contrôle de session sur chaque API, contrôle d’origine sur l’envoi, validation Zod, limite de corps JSON et suppression en cascade au retrait d’un compte.
- Navigation latérale et raccourci d’applications activés.

La migration ne réutilise ni les noms, avatars, conversations ou contenus fictifs de Gull.

## Écarts par rapport à Gull

- Les fichiers joints ne sont pas pris en charge : la référence ne fournit pas de contrat sécurisé de dépôt/stockage.
- Aucun état « en ligne », accusé de lecture, notification ou transport temps réel n’est affiché ou simulé.
- Les marqueurs « online », l’annuaire et les messages de la source HTML Gull sont statiques ; aucun reçu de lecture ni contrat de pièce jointe n’est fourni pour ce chat direct.
- La liste affiche un annuaire limité aux noms des comptes actifs du même espace LIBRARY ; elle n’expose ni e-mail ni rôle. Il n’existe pas encore de relation de contacts plus restrictive.
- L’écran React remplace les dépendances de thème/perfect-scrollbar historiques ; aucun runtime Gull n’est importé.

## Validation

- `npm test` : **PASS**, 35 tests, 0 échec.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS**, génération de `/chat`, `/api/chat/contacts` et `/api/chat/conversations/[peerId]/messages`.
- `npm run db:generate` : **PASS** avec Prisma 6.19.3.
- `npm run db:migrate` : **PASS**, migration `20261019210000_chat_messages` appliquée à PostgreSQL.
- `npm run test:chat-integration` : **PASS**, membres minimisés, session, Origin, validation de texte, échange bidirectionnel, pagination et filtrage entre participants vérifiés.
- `npm run test:calendar-integration` : **PASS** après extraction du helper HTTP partagé.
- Parcours navigateur production : connexion, recherche d’un membre, envoi d’un message et persistance après rechargement **PASS**.
- **PASS navigateur** : région ARIA `log`, chargement de 50 messages puis des 2 précédents ; l’ancre visuelle est préservée lors de la pagination. Après un envoi, la région défile effectivement jusqu’au message le plus récent.
- Largeurs 360, 390, 768, 1024, 1440 et 1920 px : **PASS**, aucun débordement horizontal.
- **PASS** : les 53 messages temporaires de la vérification ont été supprimés et l’absence des préfixes QA confirmée ; le conteneur PostgreSQL n’a pas été modifié.

## Statut

`PARTIAL — messagerie texte persistante, pagination historique, ancrage du défilement et annonces accessibles vérifiés ; pièces jointes, présence réelle, reçus de lecture et temps réel restent hors périmètre faute de contrat.`
