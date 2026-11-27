# TASK-MIG-008 — Boîte de réception Gull vers LIBRARY

## Références et correspondances

- Source écran : `TEMPLATE/gull/html/src/inbox.html`
- Référence de styles : `TEMPLATE/gull/html/src/assets/styles/sass/globals/views/_inbox.scss`
- Contrat historique : `TEMPLATE/docs/API-CONTRACTS.md`, ressources `/messages`
- Ancien écran Next : `TEMPLATE/apps/web/features/inbox/InboxPage.jsx` (référence uniquement, non importée au runtime)
- Cible : `/inbox`, protégée côté serveur
- API cible : `GET/POST /api/messages`, `GET /api/messages/:id`, `PATCH /api/messages/:id/read`

## Fonctionnalités migrées

- Dossiers Réception et Envoyés, liste paginée, détail d’un message et indicateur de non-lu.
- Rédaction/envoi à un compte actif, réponse à un message reçu et marquage automatique comme lu à l’ouverture.
- Modèle PostgreSQL propre avec relations expéditeur/destinataire et suppression en cascade.
- Autorisation serveur sur le propriétaire du dossier, les participants au détail et le destinataire du marquage lu.
- Validation Zod, session, contrôle d’origine sur les mutations et réponses sans cache.
- Navigation et raccourci d’application activés.

Le HTML Gull contient des personnes, sujets et textes de démonstration ; aucun de ces contenus n’est créé comme donnée persistante.

## Écarts par rapport à Gull

- Suppression, transfert, pièces jointes, recherche serveur et archivage ne sont pas disponibles dans le contrat historique migré ; ces actions ne sont pas présentées comme opérationnelles.
- Le formulaire de rédaction choisit parmi les membres actifs de l’espace, sans exposer leurs adresses e-mail ou rôles.
- La mise en page responsive React/Tailwind remplace les contrôles jQuery et Perfect Scrollbar historiques.

## Validation

- `npm test` : **PASS**, 39 tests.
- `npm run lint` et `npm run build` : **PASS**.
- `npm run db:generate` et `npm run db:migrate` : **PASS** ; PostgreSQL confirmé synchronisé avec le schéma Prisma.
- `npm run test:inbox-integration` : **PASS**, incluant séparation des dossiers, refus d’accès tiers et auto-envoi, contrôle Origin et marquage lu idempotent.
- `npm run test:chat-integration` et `npm run test:calendar-integration` : **PASS** (régressions).
- Parcours navigateur authentifié : **PASS** — ouverture du message non lu, marquage lu persistant, réponse envoyée et présente dans Envoyés après actualisation.
- Responsive navigateur : **PASS**, aucun débordement horizontal aux largeurs 360, 390, 768, 1024, 1440 et 1920 px.
- Les comptes et messages temporaires de vérification ont été supprimés après validation.

## Configuration locale

Le `.env` local a été complété : `DATABASE_URL` de PostgreSQL local et `APP_URL` sont définis ; le secret d’exemple a été remplacé par un secret aléatoire local non commité. Les valeurs ne sont pas consignées ici. Le mot de passe PostgreSQL correspond au paramètre local de `docker-compose.yml`, pas à un mot de passe de production.

## Statut

`DONE`
