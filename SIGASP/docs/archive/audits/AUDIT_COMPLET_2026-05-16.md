<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Audit Global SIGASP - 16 Mai 2026

## Resume executif

SIGASP dispose deja d'une base ERP modulaire solide: backend Fastify, PostgreSQL/Knex, frontend React/Vite, migrations, modules metier, RBAC historique, premiers refresh tokens, premiers audit logs et synchronisation offline initiale.

L'audit montre toutefois que le projet n'est pas encore production-grade enterprise. Les mecanismes critiques existent parfois, mais restent incomplets, fragiles ou non verifies de bout en bout. Les risques les plus importants concernent l'isolation multi-tenant, la configuration RLS PostgreSQL, les refresh tokens encore transportes par payload JSON, l'absence de schema Fastify sur la majorite des routes, et une sync offline encore limitee aux conflits simples.

Verdict: continuer en monolithe modulaire, mais traiter les corrections par phases courtes. La prochaine phase technique doit renforcer l'isolation tenant et la validation de routes avant d'etendre les modules.

## Perimetre audite

- Backend: `backend/src/app.js`, plugins, modules, services, repositories.
- Authentification: login, refresh token, logout, middleware `authenticate`.
- RBAC: `backend/src/common/rbac.js` et guards routes.
- Multi-tenant: migrations `tenant_id`, `organization_id`, RLS et repositories.
- Audit logs: plugin audit et module audit logs.
- Sync: service/repository sync et queue offline frontend.
- Frontend: service API, auth store, pages legacy et modules.
- Infrastructure: Docker Compose local, Dockerfiles presents, absence d'infra production complete.
- Documentation: README, contexte, cahier des charges, decisions.

## Etat courant observe

### Backend

Points positifs:

- Monolithe modulaire lisible avec modules metier separes.
- Plugins Fastify pour DB, auth, audit et securite.
- Services et repositories presents sur les modules principaux.
- Validation Zod presente dans plusieurs services metier.
- Gestion d'erreurs centralisee dans `app.setErrorHandler`.

Risques:

- La majorite des routes n'ont pas de `schema` Fastify. Les schemas sont surtout visibles dans `organizations` et `projects`, alors que plus de 100 routes sont declarees.
- Certaines routes techniques sont seulement authentifiees sans permission granulaire: `api-keys`, `webhooks`, `integrations`, `search`, `data-export`, `stock-disposal`.
- `GET /status` expose des totaux globaux sans authentification et sans filtre tenant.
- Le plugin securite fait une sanitation globale par remplacement de caracteres; cela peut casser des donnees legitimes et ne remplace pas une validation stricte par schema.
- `@fastify/helmet` n'est pas encore utilise; les headers sont geres manuellement.
- Pas de compression HTTP, pagination systematique ni graceful shutdown documente dans le runtime courant.

### Authentification

Points positifs:

- Access token JWT existant.
- Refresh tokens hashes en base via SHA-256.
- Rotation lors du refresh: ancien token revoque, nouveau token cree.
- Logout et logout-all presents.

Risques:

- Les refresh tokens sont retournes dans le corps JSON et non dans des cookies `httpOnly`, `sameSite=strict`, `secure`.
- Le frontend garde encore le token d'access dans Zustand persist, donc stockage local navigateur.
- Le JWT ne contient pas encore explicitement `permissions`; il contient role, tenant et organisation.
- `authenticate` ne convertit pas les erreurs JWT en erreur applicative standardisee; une signature invalide peut remonter via l'erreur interne de verification.
- La duree d'access token lue dans README est encore longue pour une cible enterprise (`8h` en dev).
- Les routes `/refresh` et `/logout` n'utilisent pas encore une strategie cookie serveur.

### RBAC

Points positifs:

- Permission guard central `requirePermission`.
- Permissions par module pour `ADMIN`, `MANAGER`, `AGENT`.
- Le frontend dispose d'un service RBAC.

Risques:

- Les roles enterprise cibles (`SUPER_ADMIN`, `ORG_ADMIN`, `PROCUREMENT`, `FINANCE`, `PHARMACY`, `WAREHOUSE`, `AUDITOR`, `VIEWER`) ne sont pas encore implementes dans `rbac.js`.
- `ADMIN` possede `*`, ce qui ne distingue pas super-admin plateforme et administrateur organisation.
- Certaines routes utilisent encore `requireManagerOrAdmin`, moins precis que les permissions.
- Les permissions export, lecture seule auditeur, pharmacie et warehouse ne sont pas encore formalisees partout.

### Multi-tenant et RLS

Points positifs:

- `organization_id` est largement utilise dans les repositories.
- Des migrations ajoutent `tenant_id` et preparent l'isolation.
- Une migration RLS active des policies PostgreSQL sur plusieurs tables metier.
- Les services filtrent souvent par organisation.

Risques critiques:

- Le proxy DB dans `plugins/db.js` s'appuie sur `fastify.request`, qui n'est pas un contexte request Fastify fiable. Le contexte tenant RLS risque donc de ne pas etre applique comme attendu.
- La migration RLS cree un role `sigasp_app` avec `BYPASSRLS`, ce qui neutralise l'objectif si l'application l'utilise.
- La policy RLS autorise `tenant_id` OU `organization_id`; il faut verifier que cela ne cree pas de pont entre tenants lors de donnees incomplètes.
- Certaines tables ou routes acceptent encore `organization_id` depuis la query ou le payload, ce qui expose a une tentative de changement tenant si le service ne revalide pas.
- La migration refresh tokens cree `tenant_id` nullable, puis remplit une table vide; les nouveaux tokens ne recopient pas tenant/organization dans `refreshTokens.create`.
- Les tests RLS PostgreSQL ne sont pas encore visibles comme filet de securite.

### Audit logs

Points positifs:

- Plugin audit global present.
- Module `audit-logs` present.
- Audit automatique des creations, modifications et suppressions sur routes `/api`.

Risques:

- Login et logout sont explicitement ignores par le plugin audit.
- Les logs ne capturent pas encore `old_data` et `new_data` separes comme demande; le schema courant semble utiliser `changes`.
- L'append-only n'est pas garanti au niveau base par trigger/policy.
- Les erreurs critiques ne sont pas toutes journalisees dans `audit_logs`.
- `tenant_id` n'est pas alimente par le plugin audit, seulement `organization_id`.

### Validation et OWASP

Points positifs:

- Zod est utilise dans les services.
- Rate limiting global via `@fastify/rate-limit`.
- Headers securite manuels presents.
- CORS plus strict en production.

Risques:

- Aucune garantie "aucune route sans schema".
- Rate limiting auth depend de `fastify.redis`, qui n'est pas initialise dans le code observe; le compteur strict peut donc etre inoperant.
- Sanitation globale par suppression de caracteres est trop grossiere.
- Pas d'anti mass assignment systematique par schema de route.
- CSP contient `unsafe-inline` et `unsafe-eval`, a reduire avant production.
- `GET /status` et certaines routes techniques peuvent exposer de l'information.

### SQLite / PostgreSQL

Points positifs:

- PostgreSQL est la base principale documentee.
- SQLite/better-sqlite3 est utilise pour tests ou offline.
- Plusieurs migrations distinguent PostgreSQL et SQLite.

Risques:

- `backend/db/production.db` est present dans l'arborescence: a verifier dans `.gitignore` et a exclure de tout deploiement SaaS.
- Les migrations multibase peuvent masquer des comportements PostgreSQL critiques non testes localement.
- Le runtime production doit refuser explicitement SQLite comme base centrale.

### Offline-first et sync

Points positifs:

- Endpoint `/api/sync`.
- Idempotence par `operationId`.
- Detection simple `server-newer`.
- Gestion partielle des conflits dans l'interface.

Risques:

- Tables supportees limitees: `products`, `suppliers`, `stock_entries`, `purchases`, `payments`.
- Pas de device registry.
- Pas de checksum.
- Pas de sync version incrementee de maniere uniforme.
- Pas de resolution de conflit par module.
- Pas de file serveur explicite ni statut persistant complet.
- Le schema sync accepte `payload: z.record(z.any())`, ce qui augmente le risque de mass assignment.

### Frontend

Points positifs:

- React/Vite en place.
- Service API Axios central.
- Store auth central.
- Pages modules nombreuses.
- UI sync visible.

Risques:

- Token d'access stocke cote navigateur via persist.
- Pas d'auto-refresh silencieux branche sur cookies.
- Pages legacy (`AlertsPage.jsx`, `DocumentsPage.jsx`, `SubscriptionsPage.jsx`) utilisent encore `localStorage.getItem('token')` et `fetch` direct.
- Les guards UI restent a harmoniser avec les roles enterprise.
- L'arborescence cible `modules/services/hooks/layouts/guards/offline/sync` n'est pas encore atteinte.

### Infrastructure et ops

Points positifs:

- Docker Compose local avec PostgreSQL, API et frontend.
- Healthcheck PostgreSQL dans Compose.
- Endpoint `/health`.

Risques:

- Pas encore de `infra/docker-compose.prod.yml`.
- Pas de dossiers `infra/nginx`, `infra/prometheus`, `infra/grafana` observes.
- Pas de metrics Prometheus.
- Pas de logs structures exportables explicitement.
- Pas de reverse proxy production documente.
- Frontend Docker expose `5173`, alors que les consignes locales parlent souvent de `5174`; a clarifier pour eviter les confusions.

## Risques prioritaires

### P0 - Bloquants production

1. Contexte tenant RLS non fiable dans `plugins/db.js`.
2. Role applicatif RLS avec `BYPASSRLS`.
3. Routes majoritairement sans schemas Fastify.
4. Refresh token non transporte par cookie httpOnly.
5. Audit logs incomplets pour login/logout et append-only non garanti.

### P1 - Securite et scalabilite

1. RBAC enterprise non implemente.
2. Routes techniques sans permissions granulaires.
3. `GET /status` non protege et non tenant-aware.
4. Sanitation globale fragile.
5. Sync payload trop permissif.
6. Absence de tests RLS/auth/sync critiques.

### P2 - Robustesse produit

1. Offline sync limitee a quelques tables.
2. Frontend encore hybride entre service API et fetch direct.
3. Infra production incomplete.
4. Pagination non obligatoire sur toutes les listes.
5. Monitoring et alerting a construire.

## Recommandation de sequence

1. Stabiliser l'isolation tenant: helper transactionnel DB, suppression du bypass RLS applicatif, tests PostgreSQL RLS.
2. Imposer les schemas de route sur auth, products, suppliers, stock, purchases, payments et sync.
3. Passer refresh token en cookie `httpOnly` avec rotation et compatibilite temporaire JSON pour ne pas casser le frontend.
4. Etendre audit logs: login/logout, erreurs critiques, old/new data, append-only.
5. Introduire les roles enterprise sans supprimer brutalement les roles historiques; mapper `ADMIN/MANAGER/AGENT` vers permissions compatibles pendant la transition.
6. Remplacer les fetch legacy frontend par le service API central.
7. Industrialiser la sync par table pilote avant generalisation.

## Conclusion

SIGASP a assez de fondation pour avancer sans refactor massif. La priorite n'est pas d'ajouter de nouveaux modules, mais de rendre les garanties transverses verifiables: tenant, auth, validation, audit et sync. Les prochaines modifications doivent etre petites, testees et accompagnees d'une decision documentee quand elles touchent l'architecture ou la securite.
