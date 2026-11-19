<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Plan de Fixes Enterprise SIGASP - 16 Mai 2026

Ce plan transforme l'audit global en backlog d'execution. L'ordre ci-dessous privilegie les garanties de securite et de donnees avant les enrichissements fonctionnels.

## Phase 0 - Stabilisation documentaire et verification

Statut: en cours.

Objectif:

- Garder une source claire entre etat actuel, cible enterprise et risques.
- Eviter les refactors larges avant audit de la zone concernee.

Livrables:

- `AUDIT_COMPLET.md` a jour.
- `PLAN_DE_FIXES.md` priorise.
- `README.md` et `AGENTS.md` alignes sur la cible enterprise.

Verification:

- `git diff --check` sur les fichiers documentaires.

## Phase 1 - Multi-tenant et RLS production-grade

Priorite: P0.

Statut: demarre.

Objectif:

- Garantir que le backend et PostgreSQL protegent tous deux les donnees tenant.

Corrections:

1. Remplacer le proxy DB base sur `fastify.request` par un helper explicite:
   - `withTenantContext(db, actor, callback)`
   - transaction obligatoire
   - `SELECT set_config('app.tenant_id', ?, true)` ou fonction equivalente locale a la transaction
   - nettoyage implicite par transaction
2. Supprimer l'utilisation applicative d'un role `BYPASSRLS`.
3. Corriger les policies RLS pour eviter les conditions trop permissives.
4. Rendre `tenant_id` non nullable sur les tables metier ciblees lorsque la migration de donnees est complete.
5. Bloquer tout `organization_id` fourni par le client si l'acteur n'est pas `SUPER_ADMIN`.
6. Ajouter tests PostgreSQL:
   - tenant A ne lit pas tenant B
   - tenant A ne modifie pas tenant B
   - absence de contexte tenant bloque l'acces
   - sync respecte l'isolation tenant

Fichiers probables:

- `backend/src/plugins/db.js`
- `backend/src/common/database.js`
- `backend/db/migrations/*tenant*`
- `backend/db/migrations/*row_level_security*`
- `backend/tests/*tenant*`

Avancement 2026-05-16:

- `backend/src/plugins/db.js` utilise maintenant `AsyncLocalStorage` pour retrouver la requete courante au lieu de `fastify.request`.
- `withTenantContext(actor, callback)` est expose pour les futurs appels transactionnels explicites.
- Le contexte tenant est ignore automatiquement hors PostgreSQL afin de conserver les tests SQLite/better-sqlite3.
- La migration RLS ne cree plus le role applicatif avec `BYPASSRLS`.
- Restent a faire: tests PostgreSQL RLS reels, durcissement des policies et generalisation transactionnelle.

## Phase 2 - Validation de routes et OWASP

Priorite: P0.

Objectif:

- Aucune route API sans schema.
- Reduire mass assignment, injection et payloads inattendus.

Corrections:

1. Ajouter des schemas Fastify sur les modules critiques:
   - auth
   - products
   - suppliers
   - stock
   - purchases
   - payments
   - sync
2. Faire echouer les payloads avec champs inconnus sur les routes d'ecriture.
3. Remplacer la sanitation globale destructrice par:
   - validation stricte
   - encodage a l'affichage cote frontend
   - sanitation ciblee uniquement sur champs HTML eventuels
4. Integrer `@fastify/helmet`.
5. Proteger ou retirer les endpoints publics d'information:
   - `/status`
   - routes techniques sans permission granulaire
6. Ajouter rate limit auth fiable sans dependance Redis optionnelle silencieuse.

Fichiers probables:

- `backend/src/app.js`
- `backend/src/plugins/security.js`
- `backend/src/modules/*/routes.js`
- `backend/src/common/schemas.js`
- `backend/tests/api.integration.spec.js`

## Phase 3 - Auth enterprise refresh tokens

Priorite: P0.

Statut: demarre.

Objectif:

- Access token court, refresh token cookie, rotation et invalidation securisee.

Corrections:

1. Ajouter configuration:
   - `ACCESS_TOKEN_TTL`
   - `REFRESH_TOKEN_TTL`
   - `COOKIE_SECURE`
   - `COOKIE_DOMAIN`
2. Envoyer le refresh token en cookie:
   - `httpOnly`
   - `sameSite=strict`
   - `secure` en production
3. Conserver temporairement la reponse JSON en mode compatibilite si necessaire, puis planifier son retrait.
4. Enrichir le JWT avec `user_id`, `tenant_id`, `role`, `permissions`.
5. Alimenter `tenant_id` et `organization_id` dans `refresh_tokens.create`.
6. Normaliser les erreurs JWT dans `authenticate`.
7. Ajouter tests:
   - login cree cookie
   - refresh rotate et revoke l'ancien
   - refresh reuse detecte/invalide la session si possible
   - logout supprime cookie et revoque le hash

Fichiers probables:

- `backend/src/modules/auth/routes.js`
- `backend/src/modules/auth/service.js`
- `backend/src/common/refreshTokens.js`
- `backend/src/plugins/auth.js`
- `frontend/src/services/api.js`
- `frontend/src/store/authStore.js`

Avancement 2026-05-16:

- Le backend pose maintenant le refresh token en cookie `httpOnly`, `SameSite=Strict`, `Secure` en production.
- La compatibilite JSON est conservee temporairement pour ne pas casser les clients existants.
- Les refresh tokens stockent `tenant_id` et `organization_id`.
- Le JWT contient maintenant `user_id`, `tenant_id`, `role` et `permissions`.
- Le frontend active `withCredentials` et tente un refresh silencieux avant de deconnecter.
- Restent a faire: tests dedies cookie/reuse, retrait planifie du refresh token JSON et durcissement anti-reuse.

## Phase 4 - RBAC enterprise

Priorite: P1.

Objectif:

- Remplacer progressivement `ADMIN/MANAGER/AGENT` par des roles enterprise sans casser l'existant.

Corrections:

1. Introduire roles cibles:
   - `SUPER_ADMIN`
   - `ORG_ADMIN`
   - `PROCUREMENT`
   - `FINANCE`
   - `PHARMACY`
   - `WAREHOUSE`
   - `AUDITOR`
   - `VIEWER`
2. Ajouter mapping de compatibilite:
   - `ADMIN` vers `ORG_ADMIN` ou `SUPER_ADMIN` selon contexte seed
   - `MANAGER` vers profil operationnel large temporaire
   - `AGENT` vers permissions limitees
3. Ajouter permissions granulaires:
   - `module:read`
   - `module:create`
   - `module:update`
   - `module:delete`
   - `module:export`
   - `module:approve`
4. Garantir `AUDITOR` lecture seule.
5. Mettre a jour frontend RBAC.

Fichiers probables:

- `backend/src/common/rbac.js`
- `backend/src/common/schemas.js`
- `backend/db/seeds/001_sigasp_seed.js`
- `frontend/src/services/rbac.js`

## Phase 5 - Audit logs append-only

Priorite: P1.

Statut: demarre.

Objectif:

- Tracer les actions sensibles sans permettre leur modification silencieuse.

Corrections:

1. Aligner le schema sur:
   - `id`
   - `tenant_id`
   - `user_id`
   - `action`
   - `module`
   - `entity_id`
   - `old_data`
   - `new_data`
   - `ip_address`
   - `device`
   - `created_at`
2. Logger login, logout, export, sync et erreurs critiques.
3. Ajouter trigger PostgreSQL append-only:
   - refuser `UPDATE`
   - refuser `DELETE`
4. Ajouter contexte tenant dans chaque log.
5. Ajouter tests d'immutabilite.

Fichiers probables:

- `backend/src/plugins/audit.js`
- `backend/src/modules/audit-logs/*`
- `backend/db/migrations/*audit*`
- `backend/tests/audit*`

Avancement 2026-05-16:

- Les actions `LOGIN`, `LOGOUT` et `LOGOUT_ALL` sont journalisees explicitement.
- Le plugin audit accepte maintenant `tenant_id`, `organization_id` et `user_id` fournis par les routes auth.
- Restent a faire: schema `old_data/new_data`, trigger append-only, audit des exports/sync/erreurs critiques et tests d'immutabilite.

## Phase 6 - Offline-first industriel

Priorite: P1.

Objectif:

- Rendre la sync fiable en faible bande passante et coupures longues.

Corrections:

1. Ajouter device registry.
2. Ajouter checksums et versions d'entites.
3. Formaliser les strategies de conflit par module.
4. Remplacer `payload: z.record(z.any())` par schemas par table.
5. Ajouter retry policy persistante cote frontend.
6. Ajouter statut de sync par operation.
7. Etendre progressivement les tables supportees apres validation des modules critiques.

Fichiers probables:

- `backend/src/modules/sync/*`
- `frontend/src/offline/*`
- `frontend/src/services/syncService.js`
- `frontend/src/pages/OfflineQueueDebugPage.jsx`

## Phase 7 - Frontend enterprise

Priorite: P2.

Objectif:

- Centraliser auth, permissions, offline et erreurs.

Corrections:

1. Remplacer les `fetch` directs et `localStorage.getItem('token')` legacy par `api`.
2. Ajouter refresh automatique compatible cookies.
3. Creer ou completer:
   - `frontend/src/modules/`
   - `frontend/src/hooks/`
   - `frontend/src/layouts/`
   - `frontend/src/guards/`
   - `frontend/src/sync/`
4. Unifier notifications et erreurs via `services/errors.js`.
5. Masquer les actions selon permissions enterprise.

Fichiers probables:

- `frontend/src/services/api.js`
- `frontend/src/store/authStore.js`
- `frontend/src/pages/AlertsPage.jsx`
- `frontend/src/pages/DocumentsPage.jsx`
- `frontend/src/pages/SubscriptionsPage.jsx`

Avancement 2026-05-16:

- Ajout de `frontend/src/modules/moduleRegistry.js` comme source unique pour routes, navigation et permissions.
- Ajout de `frontend/src/layouts/ProtectedLayout.jsx` pour centraliser session, refresh profil et routes protegees.
- Ajout de `frontend/src/guards/RequirePermission.jsx` et `frontend/src/hooks/usePermissions.js`.
- Ajout de `frontend/src/hooks/useOnlineStatus.js` et `frontend/src/sync/useAutoSync.js`.
- `AppShell` utilise maintenant la registry et affiche le statut online/offline.
- Les pages legacy `AlertsPage`, `DocumentsPage`, `SubscriptionsPage` ne font plus de `fetch` direct et deleguent aux pages module actuelles.
- Restent a faire: deplacer progressivement les pages dans `frontend/src/modules/`, ajouter tests UI/E2E de guards, et retirer le stockage access token navigateur quand le backend permettra un mode cookie-only complet.

Avancement 2026-05-19:

- Layout `AppShell` restructure: navigation sidebar fixe (`aside overflow-y-auto`), contenu principal scrollable (`main flex-1 min-h-0 overflow-auto`), racine `h-screen overflow-hidden`.
- Composant `PageHeader` rendu sticky (`sticky top-6 z-10 bg-white border border-slate-200/80 p-6 shadow-xl`) et standardise dans toutes les pages principales pour uniformiser les en-tetes de module et les actions.
- Composant `DetailPanel` ameliore avec en-tete sticky (`sticky top-0 z-10 bg-white border-b border-slate-200/80 p-6`) et contenu independamment scrollable (`overflow-y-auto`). S'applique aux vues detail (stock, achats, paiements, etc.).
- Les layouts ont ete clarifies pour ne plus laisser apparaitre le contenu principal derriere les headers collants lors du scroll.
- Build frontend valide: 844 modules, 18s.

## Phase 8 - Performance et ops

Priorite: P2.

Objectif:

- Preparer deploiement production et exploitation.

Corrections:

1. Ajouter compression HTTP.
2. Rendre pagination obligatoire sur listes.
3. Ajouter metrics Prometheus.
4. Ajouter logs structures exploitables.
5. Ajouter graceful shutdown.
6. Creer:
   - `infra/nginx/`
   - `infra/prometheus/`
   - `infra/grafana/`
   - `infra/docker-compose.prod.yml`
7. Clarifier ports frontend dev/preview entre `5173` et `5174`.

## Definition de fini par phase

Une phase est terminee seulement si:

- les changements sont incrementaux et compatibles;
- les tests pertinents passent ou le blocage est documente;
- les migrations sont reversibles quand possible;
- les decisions structurantes sont ajoutees dans `docs/DECISIONS.md`;
- le README ou la documentation technique est mise a jour si le comportement change.
