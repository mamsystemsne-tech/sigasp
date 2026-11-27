# Rapport — P01 / cartographie métier

- Date UTC : 2026-11-19T18:55:57Z
- Agent : A1
- Commit SHA : `2978373531a605e85e6c0cab87456208dc63ac47`
- Branche : master
- Périmètre : cartographie des modules métier réellement présents
- Exclusions : aucun changement applicatif, aucune migration, aucun test exécuté pour P01

## Résumé exécutif

L'application contient une coque Next.js App Router protégée par une session PostgreSQL, plusieurs domaines persistés et une importante zone d'UI Gull migrée mais non entièrement reliée à des données métier.

Constats structurants:
- Le shell sous `app/(protected)/layout.js` exige une session avant toute page protégée.
- Les opérations métier sont principalement owner-scoped dans Prisma.
- Les rôles `ADMIN` et `USER` existent; seule une partie des données d'administration vérifie réellement le rôle ADMIN.
- `/todo` est local au navigateur via `localStorage`; il ne partage pas le modèle Prisma `Task`.
- `/search` recherche uniquement une liste statique de destinations et non les données métier.
- Plusieurs dashboards, charts et UI kits présentent des données réelles, placeholders ou exemples; leur présence ne prouve pas l’intégration complète.
- P00 est `READY_FOR_AUDIT`; la publication GitHub et la livraison restent bloquées par le dépôt distant vide et l'absence d'upstream.
- Les fichiers P01 décrivent le commit indiqué ci-dessus; le rapport P00 est modifié dans le worktree et n'est pas inclus dans ce commit.

## Couverture globale

| Domaine | Statut | Niveau de preuve |
|---|---|---|
| Authentification, comptes, sessions | PARTIAL | Login/session observés; inscription et récupération automatiques indisponibles; intégration live non exécutée |
| Dashboard/navigation | PARTIAL | Certaines métriques factures/produits administrateurs observées; nombreux panneaux placeholders |
| Contacts | PARTIAL | création/liste/détail owner-scoped; aucune modification/suppression API trouvée |
| Tâches persistées | PARTIAL | CRUD owner-scoped et filtres observés |
| Todo navigateur | PARTIAL | LocalStorage isolé du modèle Task |
| Calendrier | PARTIAL | CRUD/API owner-scoped observé |
| Factures | PARTIAL | CRUD/listes avec décimaux, ownership et tests intégration déclarés |
| Inbox | PARTIAL | dossiers, envoi, lecture et ownership observés |
| Chat | PARTIAL | recherche de membres et historique observés |
| Produits/panier/checkout | PARTIAL | catalogue owner-scoped, panier persistant, E2E Playwright déclarée; checkout sans commande documentée |
| Profil | PARTIAL | lecture session sans parcours de modification confirmé |
| Recherche | PARTIAL | recherche statique uniquement |
| Administration | PARTIAL | lecture des utilisateurs réservée aux ADMIN; absence d’API d’administration complète |
| UI Gull/charts/forms/tables/widgets | PARTIAL | nombreuses routes statiques ou partiellement data-backed; validation visuelle fraîche absente |

## Index de preuves et tests déclarés

Les références ci-dessous ont été vérifiées sur le commit indiqué en en-tête. Les numéros ciblent les handlers, requêtes, modèles ou comportements concernés. « Déclaré » indique un fichier/script présent, pas une exécution réussie. Aucun test ni parcours navigateur n'a été exécuté pendant P01.

| Domaine | UI (fichier:ligne) | API / données (fichier:ligne) | Tests présents / limite vérifiée |
|---|---|---|---|
| Auth/session | `app/(protected)/layout.js:5`; `components/layout/AppShell.jsx:410` | `app/api/auth/login/route.js:67`; `app/api/auth/logout/route.js:16`; `lib/auth/session.js:17`; `prisma/schema.prisma:32` | `sessions-migration.test.mjs:8`; `scripts/test-auth-integration.js:132` couvre aussi logout; non exécutés en P01 |
| Inscription/récupération | `app/(public)/register/page.js:6`; `app/(public)/forgot-password/page.js:6` | Aucun endpoint dédié | `sessions-migration.test.mjs:46` vérifie l'absence de formulaire/API; parcours non activés |
| Dashboard/admin | `app/(protected)/dashboard/v1/page.js:1`; `app/(protected)/dashboard/v4/page.js:1` | `lib/users/admin-users.js:1`; `lib/auth/authorization.js:1`; données dashboard sous `lib/dashboard/*` et `lib/finance/*` | `dashboard-v4-users.test.mjs`; les pages ne prouvent pas que chaque panneau est alimenté |
| Contacts | `components/contacts/ContactsPage.jsx:21,60,86`; `ContactsGridPage.jsx:16,46` | `app/api/contacts/route.js:10,26,48,62`; `app/api/contacts/[id]/route.js:8,17`; `prisma/schema.prisma:153` | `contacts-migration.test.mjs`; `scripts/test-contacts-integration.js` déclaré, non exécuté |
| Tâches persistées | `components/tasks/TaskListPage.jsx:19,49,66`; `TaskBoardPage.jsx:27,52,66` | `app/api/tasks/route.js:11,35,47,57`; `app/api/tasks/[id]/route.js:10,22,31,38`; `prisma/schema.prisma:198` | `tasks-migration.test.mjs`, `task-manager-migration.test.mjs`; aucun script d'intégration task déclaré |
| Todo local | `components/todo/TodoPage.jsx:10,21,41` | `localStorage["library.todo.items.v1"]`; aucune API ni modèle Prisma | `todo-migration.test.mjs`; stockage navigateur uniquement |
| Calendrier | `components/calendar/CalendarPage.jsx:59,104,191,233,248` | `app/api/calendar/events/route.js:10,23,36,50`; `app/api/calendar/events/[id]/route.js:13,16,25,48,60`; `prisma/schema.prisma:79` | `calendar-migration.test.mjs`; `scripts/test-calendar-integration.js` déclaré, non exécuté |
| Factures | `components/invoices/InvoiceListPage.jsx:32,61`; `InvoiceCreatePage.jsx:18,56`; `InvoiceDetailPage.jsx:28,38,55` | `app/api/invoices/route.js:47,71,86,105`; `app/api/invoices/[id]/route.js:10,22,43`; `prisma/schema.prisma:126` | `invoice-migration.test.mjs`; intégration invoice déclarée, non exécutée |
| Inbox | `components/inbox/InboxPage.jsx:31,50,70,120,143,161` | `app/api/messages/route.js:10,26,52,70,76`; `app/api/messages/[id]/read/route.js:10,22`; `prisma/schema.prisma:109` | `inbox-migration.test.mjs`; `scripts/test-inbox-integration.js` déclaré, non exécuté |
| Chat | `components/chat/ChatPage.jsx:28,62,90,117,135,163` | `app/api/chat/contacts/route.js:8,28`; `app/api/chat/conversations/[peerId]/messages/route.js:19,38,55,75`; `prisma/schema.prisma:94` | `chat-migration.test.mjs`; `scripts/test-chat-integration.js` déclaré, non exécuté |
| Produits/panier | `components/products/ProductCartPanel.jsx:10,20,43`; `CheckoutReview.jsx:4` | `lib/products/cart-data.js:10`; `app/api/cart/route.js:10,16`; `app/api/cart/items/[id]/route.js:10,26`; `prisma/schema.prisma:166,183` | `product-cart.test.mjs`, `product-pages-migration.test.mjs`, `tests/e2e/product-cart.spec.js` déclaré mais non exécuté; aucun script d'intégration panier |
| Profil | `app/(protected)/pages/profile/page.js:1`; `components/profile/ProfilePage.jsx:4`; `ProfileTabs.jsx:13` | `lib/auth/session.js:76`; aucune mutation API de profil trouvée | `profile-migration.test.mjs` |
| Recherche | `components/search/SearchResultsPage.jsx:7,34,39` | Index local de destinations; aucune API métier | `search-results-migration.test.mjs` |

## 1. Authentification, comptes et sessions

**Objectif:** ouvrir une session utilisateur, protéger le shell et vérifier l'identité côté serveur.

**Routes UI/API:**
- UI: `/login`, `/register`, `/forgot-password`, `/sessions/*`
- API: `POST /api/auth/login`, `POST /api/auth/logout`
- Protection shell: `app/(protected)/layout.js:1-8`
- Aucun endpoint d'inscription publique ou de récupération de mot de passe n'est déclaré.

**Fichiers clés:**
- `apps/web/app/(protected)/layout.js:1-8`: redirection si aucune session.
- `apps/web/lib/auth/session.js:17-68`: cookie HttpOnly, HMAC du token, expiration et révocation.
- `apps/web/app/api/auth/login/route.js:67-90`: origine, Zod, tentative de connexion, utilisateur actif, création de session.
- `apps/web/app/api/auth/logout/route.js:16-27`: origine, révocation, cookie expiré.
- `apps/web/prisma/schema.prisma:32-77`: User/Session/AuthLoginAttempt.
- `apps/web/app/(public)/register/page.js:6-23` et `forgot-password/page.js:6-23`: pages d'information sans mutation.

**Modèles/règles:** `User`, `Session`, `AuthLoginAttempt`, enum `Role(ADMIN, USER)`, mot de passe stocké en hash, compte actif requis.

**Permissions:** les pages protègent via session serveur. Le rôle n'est pas suffisant partout: certaines opérations utilisent seulement l'utilisateur courant. ADMIN est utilisé pour le répertoire des utilisateurs récents.

**Parcours nominal:** formulaire login → origine vérifiée → limites tentatives → hachage vérifié → session créée → cookie HttpOnly → redirection `/dashboard/v1`.

**Erreurs/cas limites:** origine absente/non autorisée, body invalide, compte désactivé, mauvais mot de passe, trop de tentatives, session expirée/révoquée.

**Tests:** `auth.test.mjs`, `sessions-migration.test.mjs`, `scripts/test-auth-integration.js` (déclaré); aucune exécution P01.

**Gull:** `sessions/signin.html`, `sessions/signup.html`, `sessions/forgot.html`; ces deux derniers parcours restent explicitement non fonctionnels côté produit.

**Statut: PARTIAL**. La rate limiting est présente en code; `README.md` indique qu'elle n'est pas déclarée prête pour la production. L'inscription publique et l'auto-réinitialisation sont absentes, à confirmer comme choix produit.

## 2. Dashboard et navigation

**Objectif:** présenter les quatre versions de dashboard et la navigation Gull.

**Routes:** `/dashboard/v1`, `/dashboard/v2`, `/dashboard/v3`, `/dashboard/v4`, `/`, `/finance`.

**Fichiers clés:**
- `apps/web/app/(protected)/dashboard/v1/page.js:1-80`
- `apps/web/app/(protected)/dashboard/v4/page.js:1-120`
- modules `lib/dashboard/*`, `lib/finance/*`, `lib/users/admin-users.js:1-14`, `lib/auth/authorization.js:1-3`

**Données:** factures payées, ventes, tâches, produits, contacts/inbox selon certains modules; panneaux encore explicitement placeholders.

**Règles:** ownership utilisateur transmis aux agrégats. ADMIN requis pour `getAdminRecentUsers`.

**Cas limites:** aucune donnée, compte non ADMIN, erreur source ou perte de données.

**Tests:** tests statiques/dashboard nombreux; pas d'exécution P01.

**Gull:** quatre versions historiques; nouvelle source real-data distinguée des exemples.

**Statut: PARTIAL**.

## 3. Contacts

**Objectif:** gérer le carnet personnel.

**Routes:** `/contacts`, `/contacts/grid`, `/contacts/[id]`

**API:** `GET/POST /api/contacts`, `GET /api/contacts/[id]`

**Modèle:** `Contact(ownerId)`; cascade avec `User`.

**Preuve:** filtres/pagination/Zod, ownership dans les requêtes Prisma et absence de données étrangères. Aucune route de modification ou suppression de contact n'a été trouvée; il ne s'agit pas d'un CRUD complet.

**Tests:** `contacts-migration.test.mjs` et script d'intégration contact déclarés.

**Gull:** pages Gull contacts; comparaison visuelle finale non confirmée.

**Preuves:** `app/api/contacts/route.js:10,26,48,62`, `app/api/contacts/[id]/route.js:8,17`, `prisma/schema.prisma:153-162`.

**Statut: PARTIAL**.

## 4. Tâches persistées

**Objectif:** gérer le gestionnaire de tâches associé au compte.

**Routes:** `/tasks/board`, `/tasks/list`

**API:** `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/[id]`

**Fichiers clés:** `apps/web/app/api/tasks/route.js:11-59`, `apps/web/app/api/tasks/[id]/route.js`.

**Modèle:** `Task(ownerId, description, priority, status)`.

**Règles:** enum de priorité/statut, filtres ACTIVE/CLOSED, plage UTC, pagination, transaction RepeatableRead pour la liste, ownership sur lecture et mutation.

**Cas limites:** filtre invalide, tâche étrangère, identifiant UUID invalide, pages hors borne.

**Tests:** `tasks-migration.test.mjs`, `task-manager-migration.test.mjs`; aucun script d'intégration task n'est déclaré.

**Gull:** task manager list/board; affectation d'équipe absente du modèle, donc hors périmètre.

**Preuves:** `app/api/tasks/route.js:11,35,47,57`, `app/api/tasks/[id]/route.js:10,22,31,38`, `prisma/schema.prisma:198-208`. Aucun script d'intégration dédié aux tâches n'est déclaré.

**Statut: PARTIAL**.

## 5. Todo local

**Objectif:** fournir une liste de tâches simple semblable à Gull.

**Route:** `/todo`

**Fichier:** `apps/web/components/todo/TodoPage.jsx:1-77`

**Persistance:** `localStorage["library.todo.items.v1"]` dans le navigateur.

**Comportement:** ajout, bascule, suppression, état vide, gestion de stockage illisible.

**Distinction:** aucune relation avec `Task`, aucun partage entre appareils/utilisateurs, aucune autorisation serveur; il ne s'agit pas d'une fonctionnalité persistée PostgreSQL.

**Tests:** `todo-migration.test.mjs`.

**Statut: PARTIAL**.

## 6. Calendrier

**Objectif:** gérer les événements personnels.

**Routes:** `/calendar`

**API:** `GET/POST /api/calendar/events`, `GET/PATCH/DELETE /api/calendar/events/[id]`

**Modèle:** `CalendarEvent(ownerId, title, description, startsAt, endsAt)`.

**Règles:** période chevauchante, fin exclusive par borne, fin postérieure au début, ownership.

**Tests:** `calendar-migration.test.mjs`, intégration PostgreSQL déclarée.

**Gull:** plusieurs variantes calendar/calendar-two/layout; fidélité visuelle pixel-perfect non revendiquée.

**Preuves:** `app/api/calendar/events/route.js:10,23,36,50`, `app/api/calendar/events/[id]/route.js:13,16,25,48,60`, `prisma/schema.prisma:79-90`.

**Statut: PARTIAL**.

## 7. Factures

**Objectif:** créer, consulter et modifier les factures du compte.

**Routes:** `/invoice`, `/invoice/[id]`, `/invoice/new`, `/invoice/edit/[id]`

**API:** `GET/POST /api/invoices`, `GET/PATCH /api/invoices/[id]`

**Modèle:** `Invoice(ownerId, number, client, amount, lineItems, taxAmount, status, issuedOn)`.

**Règles:** montant Decimal, limite maximale, regroupement ligne items, unicité `(ownerId, number)`, code P2002 → 409.

**Cas limites:** montant trop élevé, numéro dupliqué, facture étrangère, données invalides.

**Tests:** `invoice-migration.test.mjs`, intégrations invoice déclarées.

**Gull:** structure et variantes invoice; paiements réels absents du modèle/API.

**Preuves:** `app/api/invoices/route.js:47,71,86,105`, `app/api/invoices/[id]/route.js:10,17,22,43`, `prisma/schema.prisma:126-149`. Le template Gull identifié est `invoice.html`; aucun fichier Gull `invoice-new.html` ou `invoice-details.html` n'a été trouvé.

**Statut: PARTIAL**.

## 8. Inbox

**Objectif:** envoyer et recevoir des messages dans une boîte personnelle.

**Routes:** `/inbox`

**API:** `GET/POST /api/messages`, `GET /api/messages/[id]`, `PATCH /api/messages/[id]/read`

**Modèle:** `InboxMessage(senderId, recipientId, subject, body, readAt)`.

**Règles:** dossier inbox/sent, destinataire actif existant, interdiction d'envoi à soi-même, ownership lecture.

**Tests:** `inbox-migration.test.mjs`, intégration inbox déclarée.

**Gull:** inbox HTML; aucun attachement confirmé.

**Preuves:** `app/api/messages/route.js:10,26,52,70,76`, `app/api/messages/[id]/read/route.js:10,22`, `prisma/schema.prisma:109-122`.

**Statut: PARTIAL**.

## 9. Chat

**Objectif:** conversation directe entre utilisateurs actifs.

**Routes:** `/chat`

**API:** `GET /api/chat/contacts`, `GET/POST /api/chat/conversations/[peerId]/messages`

**Modèle:** `ChatMessage(senderId, recipientId, body)`.

**Règles:** exclusions du soi, utilisateurs actifs, recherche limitée, pagination et ownership conversation.

**Tests:** `chat-migration.test.mjs`, intégration chat déclarée.

**Gull:** chat; notifications temps réel/présence hors périmètre réel.

**Preuves:** `app/api/chat/contacts/route.js:8,28`, `app/api/chat/conversations/[peerId]/messages/route.js:19,38,55,75`, `prisma/schema.prisma:94-105`.

**Statut: PARTIAL**.

## 10. Produits, panier et checkout

**Objectif:** afficher un catalogue personnel, gérer un panier persistant et présenter une revue de commande.

**Routes:** `/products`, `/product/[id]`, `/cart`, `/checkout`

**API:** `GET/POST /api/cart`, `PATCH/DELETE /api/cart/items/[id]`

**Modèles:** `Product`, `CartItem`, relations vers `User` et `Product`.

**Règles:** ajout par propriétaire, stock, quantité 1–99, upsert/incrément, item étranger introuvable.

**Écart:** `/checkout` ne crée pas de commande/paiement identifié dans les fichiers cartographiés.

**Tests:** `product-cart.test.mjs`, `product-pages-migration.test.mjs`, `tests/e2e/product-cart.spec.js`. L'E2E Playwright est déclaré mais non exécuté pour P01; il requiert `ADMIN_EMAIL` et `ADMIN_PASSWORD` et se marque skip si ces identifiants sont absents. Aucun script d'intégration panier n'est déclaré.

**Preuves:** `lib/products/cart-data.js:10-57`, `app/api/cart/route.js:10,16`, `app/api/cart/items/[id]/route.js:10,26`, `prisma/schema.prisma:166-194`.

**Statut: PARTIAL**.

## 11. Profil

**Objectif:** afficher les informations de la session.

**Route:** `/pages/profile`

**Fichier:** `app/(protected)/pages/profile/page.js`.

**Données:** utilisateur courant issu de `getRequestSessionUser`.

**Limite:** aucune route PATCH utilisateur ni changement de mot de passe cartographiés dans le périmètre API actuel.

**Tests:** `profile-migration.test.mjs`.

**Gull:** source historique identifiée dans `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/pages/user-profile/user-profile.component.html` et l'édition compact; test de migration vérifie les quatre onglets, mais aucun sign-off visuel frais n'a été exécuté.

**Statut: PARTIAL**.

## 12. Recherche

**Objectif:** retrouver une destination LIBRARY.

**Route:** `/search`

**Fichier:** `apps/web/components/search/SearchResultsPage.jsx:1-56`.

**Règle:** index statique réel de destinations; accent-insensitive, aucune donnée métier.

**Tests:** `search-results-migration.test.mjs`.

**Statut: PARTIAL**.

## 13. Administration

**Objectif:** consulter les comptes récents et distinguer ADMIN/USER.

**Fichiers:** `lib/users/admin-users.js:1-20`, `lib/auth/authorization.js:1-3`.

**Règle:** session active obligatoire, rôle ADMIN obligatoire, comptes désactivés exclus.

**Limite:** aucune API/page complète de gestion, création, désactivation ou modification de rôle cartographiée.

**Tests:** `dashboard-v4-users.test.mjs`, `auth.test.mjs`.

**Statut: PARTIAL**.

## 14. UI, charts, formulaires, tables, widgets

**Objectif:** reproduire les composants Gull et leurs interactions dans les variantes Next.js.

**Périmètre:** environ 100 pages protégées, notamment `/charts/*`, `/forms/*`, `/tables/*`, `/uikits/*`, `/widgets/*`, `/icons/*`, `/editor`, `/upload`.

**Règles:** UI protected par le même shell; beaucoup de composants sont statiques ou locaux.

**Incohérences:** les composants peuvent être bien structurés sans data contract ni API. Les noms Gull ne prouvent pas une migration comportementale/visuelle vérifiée.

**Sources Gull vérifiées:** exemples présents sous `TEMPLATE/gull/html/src/` (`charts.*.html`, `form.*.html`, `tables.html`, `widget-*.html`); les motifs de chemin `uikits/*.html`, `forms/*.html`, `tables/*.html`, `charts/*.html` et `widgets/*.html` ne correspondent pas à l'arborescence réelle du template.

**Tests:** dizaines de tests statiques de provenance/migration sous `apps/web/*.test.mjs`; le `.next`/Playwright n'est pas une preuve P01 fraîche.

**Statut: PARTIAL/BLOCKED pour visual sign-off**.

## Doublons et incohérences

- `/todo` (localStorage) vs `/tasks/board` et `/tasks/list` (Prisma): deux notions de tâche sans synchronisation.
- Inbox vs chat: deux modèles distincts sans UX unifiée.
- `/search`: navigation statique vs recherche métier inexistante.
- `Checkout`: revue de panier sans modèle de commande ou paiement observé.
- Plusieurs dashboards: certaines métriques factures réelles, mais d'autres restent placeholders.
- Rapportages historiques: les statuts `migrated` dans `route-matrix.json` ne remplacent pas les preuves live; les champs de validation doivent être reclassés comme historiques.

## Cas transverses

- Authentification/authorisation: cookie HttpOnly, SameSite lax, Secure en production.
- Ownership: applicatif, non browser-supplied.
- Validation: Zod côté serveur sur les routes API.
- CSRF/origine: vérification `Origin` + `APP_URL` sur mutations.
- Pas de données simulées en runtime pour les domaines persistés, mais présence de placeholders explicitement affichés dans certaines pages.
- Fichiers, uploads, notifications temps réel, recherche métier globale et services externes ne sont pas cartographiés comme domaines backend réels.

## Couverture et limites

Cartographié par lecture du layout, du schéma Prisma, des Route Handlers principaux, des composants clés et des tests. Les interactions navigateur, les suites PostgreSQL, Playwright et le responsive n'ont pas été exécutés. Les fichiers statiques non inspectés individuellement ont été regroupés sous UI/charts; aucun statut MIGRATED n'est déduit de leur simple présence.

## Questions produit à la date du relevé

1. L'accès doit-il rester provisionné par ADMIN ou faut-il activer l'inscription publique et l'auto-récupération du mot de passe?
2. Faut-il synchroniser ou supprimer la liste Todo locale au profit du gestionnaire Prisma `/tasks/*`?
3. `/checkout` doit-il créer une commande, réserver le stock ou déclencher un paiement, ou rester une revue sans commande?
4. Une gestion administrative des utilisateurs (création, désactivation, rôles) est-elle requise pour la RC?
5. La recherche doit-elle évoluer vers des données métier persistées avec autorisation/ownership?
6. Quels panneaux de dashboard/UI restent obligatoires pour la release? Lesquels peuvent rester explicitement placeholders?
7. Quels écrans Gull nécessitent une validation pixel-level contre quelle variante/source, avec quelle taille et quel sign-off humain?

## Addendum — décisions produit adoptées le 2026-11-19

- **Accès et administration (ADR-008):** comptes provisionnés par opérateur; pas d'inscription publique ni de récupération automatique. Aucun accès ADMIN transversal ni CRUD complet des utilisateurs; ADR-006 reste la règle.
- **Tâches:** `/tasks/*` est la gestion persistante; `/todo` reste une liste locale séparée sans synchronisation.
- **Commerce:** `/checkout` est une revue, pas une commande. Aucun paiement ni réservation de stock; `stockStatus` n'est pas une quantité d'inventaire.
- **Recherche et dashboards:** la recherche demeure un index de navigation; les panneaux sans données réelles restent explicitement des placeholders et ne constituent pas une fonction validée.
- **Sign-off Gull (ADR-011):** comparaison par route aux six largeurs définies dans `AGENTS.md`, vérification clavier et écarts documentés; pas de pixel-perfect. Un propriétaire produit doit accepter les écarts intentionnels. Aucun sign-off n'est déduit sans captures et validation comportementale.
