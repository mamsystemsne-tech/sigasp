<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Audit SIGASP - 17 mai 2026

## Resume executif

SIGASP dispose d'une base applicative avancee: backend Fastify modulaire, PostgreSQL via Knex, frontend React/Vite, migrations, modules ERP nombreux, premiers refresh tokens, premiers audit logs, premiers controles multi-tenant et synchronisation offline initiale.

Le projet n'est toutefois pas encore production-ready enterprise. Les briques critiques existent souvent, mais elles restent incompletes, non uniformes ou non verifiees sur PostgreSQL reel. Les risques majeurs concernent l'isolation tenant/RLS, le decalage schema SQL/repositories, l'absence de schemas Fastify sur la majorite des routes, le RBAC backend encore historique, l'audit append-only non garanti et une sync offline encore permissive.

Verdict: orange/rouge pour une mise en production SaaS. La trajectoire est bonne, mais il faut traiter les garanties transverses avant d'ajouter de nouveaux modules.

## Perimetre audite

- Documentation: `README.md`, `docs/CONTEXT.md`, `docs/CAHIER_DES_CHARGES.md`, `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/RBAC_MATRIX.md`, `AUDIT_COMPLET.md`, `PLAN_DE_FIXES.md`.
- Backend: `backend/src/app.js`, plugins `db`, `auth`, `audit`, `security`, modules routes/services/repositories.
- Auth/RBAC: JWT, refresh tokens, permissions backend/frontend, guards Fastify.
- Multi-tenant/RLS: migrations `organization_id`, `tenant_id`, `row_level_security`, usage repositories.
- Sync/offline: `backend/src/modules/sync/*`, `frontend/src/offline/sqliteClient.js`, `frontend/src/services/syncService.js`.
- Frontend: store auth, service API, module registry, guards, offline/sync.
- Migrations et donnees: `backend/db/migrations`, seeds, presence de `backend/db/production.db`.
- Infra: Dockerfiles, `infra/docker-compose.yml`, absence d'infra prod complete.
- Qualite: execution de `npm test`.

## Verification executee

Commande lancee:

```bash
npm test
```

Resultat courant du 17 mai 2026:

- 11 fichiers de tests passent.
- 47 tests passent.
- Duree observee: 43.23s.
- Couverture fonctionnelle verifiee: auth, RBAC, documents, alertes, finance, paiements, achats, stock, sync et integrations API.

Historique du cycle d'audit:

- Audit initial: 10 fichiers de tests passaient, 37 tests passaient, `backend/tests/documents.service.spec.js` echouait avec 5 tests en erreur.
- Apres corrections de reconciliation `documents`, alignement RBAC enterprise backend, blocage d'escalade de roles et propagation `tenant_id` sur les ecritures critiques: 11 fichiers de tests passent, 47 tests passent.

Cause observee:

- Le repository/service `documents` attend des colonnes `name`, `original_name`, `size_bytes`, `linked_entity_id`, `description`, `status`, `file_path`.
- La table `documents` creee par les migrations historiques ne correspond pas a ce modele dans l'environnement de test, notamment erreur `table documents has no column named description`.

Impact:

- Le modele documents n'est pas coherent entre migrations, repository et tests.
- Les tests backend ne peuvent pas etre consideres verts.
- Toute industrialisation audit/exports/documents doit commencer par une migration de reconciliation compatible donnees existantes.

Addendum post-audit:

- Correction appliquee dans `backend/db/migrations/202605170001_reconcile_documents_schema.js`.
- `backend/src/modules/documents/repository.js` renseigne aussi les colonnes legacy necessaires.
- `npm test` passe apres correction.

Addendum RBAC post-audit:

- `backend/src/common/rbac.js` connait maintenant les roles enterprise cibles.
- `AUDITOR` est teste en lecture seule.
- Le service auth bloque l'attribution/promotion non autorisee vers les roles plateforme.
- `backend/db/migrations/202605170002_add_enterprise_user_roles.js` etend l'enum PostgreSQL `user_role`.

Addendum tenant post-audit:

- `backend/src/common/tenant.js` normalise `organizationId` et `tenantId` depuis l'acteur authentifie.
- Les creations critiques `products`, `suppliers`, `stock`, `purchases`, `payments`, `documents` et le flux `sync` propagent maintenant `tenant_id` cote serveur.
- Les payloads client ne peuvent pas fournir directement le `tenant_id`; il vient de `request.user`.
- Le test d'integration API verifie que le `tenant_id` persiste correspond au `tenant_id` du JWT.

## Contradictions documentaires

1. `docs/CAHIER_DES_CHARGES.md` indique encore "ne pas reintroduire de multi-tenant dans la V1".
2. `README.md`, `AGENTS.md` et `docs/DECISIONS.md` cadrent maintenant SIGASP comme ERP SaaS multi-tenant enterprise avec RLS.
3. `docs/RBAC_MATRIX.md` decrit encore principalement `ADMIN/MANAGER/AGENT`, alors que le frontend reconnait deja les roles enterprise et le backend reste majoritairement sur les roles historiques.
4. Les ports frontend sont contradictoires selon les documents et fichiers: Vite local cible `5174`, Docker expose `5173`.
5. Le cahier des charges simplifie le perimetre produit autour d'une V1 legere, tandis que les migrations et modules actuels couvrent deja une trajectoire SaaS plus large: subscriptions, alerts, documents, budgets, warehouses, transfers, audit logs, reports, API keys, webhooks, integrations, search et data export.

Decision recommandee:

- Declarer officiellement la cible courante comme multi-tenant enterprise.
- Mettre a jour `docs/CAHIER_DES_CHARGES.md` et `docs/RBAC_MATRIX.md` avant refactor large RBAC/RLS.

## Constats positifs

- Architecture backend lisible en monolithe modulaire avec routes/services/repositories sur les modules principaux.
- PostgreSQL est la base principale en dev/prod; SQLite/better-sqlite3 est limite aux tests et `sql.js` au mode offline frontend.
- Refresh tokens haches en base avec rotation au refresh.
- Cookies refresh `HttpOnly`, `SameSite=Strict`, `Secure` en production deja poses, avec compatibilite JSON temporaire.
- JWT enrichi avec `user_id`, `tenant_id`, role et permissions.
- `/status` est maintenant protege par authentification et permission `reports:read`.
- Audit explicite de `LOGIN`, `LOGOUT`, `LOGOUT_ALL`.
- Frontend centralise deja Axios, refresh silencieux, guards et registry de modules.
- Sync offline dispose d'une queue locale, retries avec backoff, detection simple de conflits et resolution utilisateur.

## Risques P0 - Bloquants production

### P0.1 RLS non encore garantie en production

Constats:

- La migration RLS active Row Level Security mais n'utilise pas `FORCE ROW LEVEL SECURITY`.
- La connexion applicative utilise encore `sigasp_admin` par defaut, potentiellement proprietaire ou role trop privilegie.
- Le role `sigasp_app` est cree par migration, mais n'est pas branche dans `DATABASE_URL`.
- `set_tenant_context` utilise `set_config(..., false)`, donc un contexte de session qui doit etre nettoye manuellement.
- Les requetes directes hors `withTenantContext` peuvent echapper a l'intention transactionnelle.

Impact:

- Une erreur de pool, de nettoyage ou de role DB peut exposer des lignes cross-tenant.
- Les tests SQLite ne prouvent pas l'efficacite PostgreSQL RLS.

Actions requises:

- Utiliser un role applicatif non-owner, sans `BYPASSRLS`.
- Activer `FORCE ROW LEVEL SECURITY` sur les tables metier.
- Remplacer le contexte session par `set_config(..., true)` dans transaction.
- Generaliser `withTenantContext(actor, callback)` sur les routes/services critiques.
- Ajouter des tests PostgreSQL RLS reels.

Etat du 17 mai 2026:

- Migration additive `202605170003_harden_rls_tenant_context.js` ajoute `FORCE ROW LEVEL SECURITY`, remplace le helper tenant par un contexte transactionnel local et prepare `sigasp_app` sans `BYPASSRLS`.
- Les routes critiques `products`, `suppliers`, `stock`, `purchases`, `payments` et `sync` utilisent maintenant `fastify.withTenantContext`.
- La suite backend SQLite/Vitest reste verte avec 47 tests.
- Reste a valider sur PostgreSQL reel avec role applicatif non-owner et RLS active.

### P0.2 Ecritures metier sans `tenant_id` - partiellement corrige dans ce cycle

Constats:

- Les repositories metier renseignent largement `organization_id`, mais rarement `tenant_id`.
- Recherche `tenant_id` dans `backend/src/modules` montre essentiellement auth/audit, pas products/suppliers/purchases/payments/stock/documents.
- La migration `202605010001_add_tenant_uuid_support.js` rend `tenant_id` non nullable sur PostgreSQL pour beaucoup de tables apres backfill.

Impact:

- Les nouvelles insertions PostgreSQL risquent d'echouer ou de creer des lignes non isolables si les contraintes ne sont pas appliquees uniformement.

Actions requises:

- Continuer l'injection `tenant_id` depuis l'acteur cote service/repository sur les modules restants.
- Ajouter tests d'insertion par module sous contexte tenant au-dela du flux produit deja couvert.
- Verifier chaque table metier creee apres la migration tenant.
- Ajouter une verification PostgreSQL reelle avec `tenant_id NOT NULL` et RLS active.

### P0.3 Schema documents incoherent - corrige dans ce cycle

Constats:

- `documents` repository/service/tests ne correspondent pas aux migrations existantes.
- `npm test` echoue sur 5 tests documents.

Impact:

- Module documents non fiable.
- Risque de migration PostgreSQL incomplete ou de runtime casse.

Actions requises:

- Migration de reconciliation ajoutee.
- Repository compatible avec les colonnes legacy.
- Verification SQLite/test effectuee via `npm test`.
- Reste a valider sur PostgreSQL reel avec donnees existantes.

### P0.4 Routes majoritairement sans schema Fastify

Constats:

- Les schemas Fastify sont visibles surtout dans `auth` login/refresh/logout, `organizations` et `projects`.
- Les modules critiques `products`, `suppliers`, `stock`, `purchases`, `payments`, `sync`, `documents`, `alerts`, `finance`, `reports`, `data-export` n'ont pas de schema Fastify systematique.
- La validation Zod service aide, mais ne couvre pas response schema, params/query schema ni rejet uniforme des champs inattendus au niveau HTTP.
- Le rejet `additionalProperties: false` n'est pas une convention globale, ce qui laisse des chemins de mass assignment selon les modules.

Impact:

- Mass assignment, payloads inattendus, erreurs heterogenes et surface OWASP non maitrisee.

Actions requises:

- Ajouter schema `body`, `params`, `querystring`, `response` sur toutes les routes API.
- Bloquer `additionalProperties` sur les routes d'ecriture.
- Documenter une convention commune de schemas.

Etat du 17 mai 2026:

- `backend/src/common/httpSchemas.js` centralise les schemas HTTP pour les modules critiques.
- Les routes `products`, `suppliers`, `stock`, `purchases`, `payments` et `sync` valident maintenant params/query/body au niveau Fastify.
- Les ecritures metier critiques bloquent les champs inattendus via `additionalProperties: false`.
- La suite backend passe avec 48 tests.
- Reste a etendre la convention aux autres modules (`documents`, `alerts`, `reports`, `data-export`, `warehouses`, etc.) et a ajouter progressivement des response schemas.

### P0.5 RBAC backend incompatible cible enterprise - premiere couche corrigee

Constats initiaux:

- `backend/src/common/schemas.js` limite les roles a `ADMIN`, `MANAGER`, `AGENT`.
- `backend/src/common/rbac.js` ne contient pas les roles cibles `SUPER_ADMIN`, `ORG_ADMIN`, `PROCUREMENT`, `FINANCE`, `PHARMACY`, `WAREHOUSE`, `AUDITOR`, `VIEWER`.
- Le frontend `frontend/src/services/rbac.js` connait deja ces roles enterprise.
- Plusieurs routes utilisent encore `requireManagerOrAdmin` ou seulement `authenticate`.

Impact:

- Les roles enterprise peuvent etre affiches cote UI mais refuser ou mal fonctionner cote API.
- `ADMIN: ["*"]` confond super-admin plateforme et admin organisation.

Actions requises:

- Roles enterprise backend ajoutes avec compatibilite historique.
- `AUDITOR` lecture seule garanti par tests unitaires.
- Remplacer progressivement `requireManagerOrAdmin` par permissions explicites.
- Reste a valider la migration enum sur PostgreSQL reel.

## Risques P1 - Securite et coherence

### P1.1 Audit logs non append-only

Constats:

- Les logs utilisent encore `changes` au lieu de `old_data`/`new_data` separes.
- Aucun trigger PostgreSQL observe pour interdire `UPDATE`/`DELETE` sur `audit_logs`.
- Les exports, erreurs critiques, changements de permissions et sync ne sont pas tous journalises explicitement.

Actions requises:

- Migration audit logs cible.
- Triggers append-only.
- Tests d'immuabilite.
- Audit explicite export/sync/permissions/erreurs critiques.

Etat du 17 mai 2026:

- Migration additive `202605170004_harden_audit_logs_append_only.js` ajoute `module`, `old_data`, `new_data`, `device` et `created_at`.
- PostgreSQL dispose maintenant de triggers `BEFORE UPDATE` et `BEFORE DELETE` pour rendre `audit_logs` append-only.
- Le plugin audit renseigne les nouveaux champs et insere sous contexte tenant quand disponible.
- Reste a ajouter un test PostgreSQL d'immuabilite et a etendre l'audit explicite aux exports, sync fine, erreurs critiques et changements de permissions.

### P1.2 Refresh token encore compatible JSON et anti-reuse incomplet

Constats:

- Le cookie securise existe.
- Le refresh token est encore retourne dans le body JSON par compatibilite.
- La rotation revoque l'ancien token, mais la reutilisation d'un token deja revoque ne semble pas declencher invalidation de session famille/device.
- La table refresh_tokens n'a pas de device registry structuree distincte.

Actions requises:

- Garder compat JSON temporaire avec date de retrait documentee.
- Ajouter detection de reuse et invalidation des sessions associees.
- Ajouter device/session id, user agent hash, ip metadata, revoked_reason.

Etat du 17 mai 2026:

- Migration additive `202605170005_harden_refresh_token_reuse_detection.js` ajoute `revoked_reason` et `replaced_by_token_id`.
- `refresh_tokens` passe sous `FORCE ROW LEVEL SECURITY` en PostgreSQL.
- La reutilisation d'un refresh token deja revoque invalide maintenant toutes les sessions de l'utilisateur.
- Un test dedie couvre ce scenario; la suite backend passe avec 48 tests.
- Reste a structurer une vraie device/session registry et a planifier le retrait du refresh token dans le body JSON.

### P1.3 Security plugin fragile

Constats:

- `@fastify/helmet` n'est pas installe ni utilise; les headers sont poses manuellement.
- Le rate limiting auth strict depend de `fastify.redis`, non initialise, donc potentiellement inoperant.
- La sanitation globale supprime des caracteres (`<>'"&`) dans body/query/params, ce qui peut corrompre des donnees legitimes et ne remplace pas la validation stricte.
- CSP contient `unsafe-inline` et `unsafe-eval`.

Actions requises:

- Installer et configurer `@fastify/helmet`.
- Remplacer la sanitation destructrice par schemas stricts et sanitation ciblee.
- Mettre un rate limiter auth fiable en memoire/dev et Redis/prod.
- Durcir CSP pour le frontend build de production.

### P1.4 Routes techniques trop peu granuleuses

Constats:

- `api-keys`, `webhooks`, `integrations`, `search`, `data-export`, `stock-disposal` sont parfois seulement authentifiees ou acceptent `organization_id` depuis query.
- Certaines routes listent par `organization_id` fourni par le client au lieu de derivation acteur.
- Les routes `projects` et certains modules logistiques conservent des chemins imbriques ou des conventions historiques qui doivent etre stabilises avant exposition publique.

Actions requises:

- Interdire `organization_id` client hors super-admin explicite.
- Ajouter permissions `module:read/create/update/delete/export/admin`.
- Ajouter tests cross-tenant par module.

### P1.5 Contraintes SQL multi-tenant insuffisantes

Constats:

- Plusieurs uniques historiques semblent globaux (`products.sku`, `suppliers.code`, `purchases.reference`, `payments.reference`) au lieu de `UNIQUE(tenant_id, field)` ou `UNIQUE(organization_id, field)`.
- Les FK ne garantissent pas toujours que parent/enfant appartiennent au meme tenant.

Actions requises:

- Migrer vers contraintes composites tenant-aware.
- Ajouter validations avant migration pour doublons existants.
- Ajouter index `(tenant_id, id)` et FK composites sur liens critiques.

## Risques P2 - Produit, offline et operations

### P2.1 Sync offline encore industrielle incomplete

Constats:

- Tables supportees: `products`, `suppliers`, `stock_entries`, `purchases`, `payments`.
- `payload: z.record(z.any())` reste permissif.
- Pas de checksum, device registry serveur, sync session, versioning uniforme ni strategie par module.
- `operationId` derive de `originNode-id`; collision possible entre clients si originNode non unique.

Actions requises:

- Ajouter device registry et origin node unique par appareil.
- Ajouter checksum payload, entity version, idempotency key robuste.
- Remplacer payload libre par schemas par table.
- Ajouter table `sync_conflicts` et politiques par module.

### P2.2 Frontend encore expose via access token persiste

Constats:

- Access token stocke dans Zustand persist/localStorage.
- Offline SQLite est aussi stocke dans localStorage sous forme d'export SQL.js.
- Les permissions UI existent, mais ne remplacent pas le backend.

Actions requises:

- Prevoir transition vers access token en memoire + refresh cookie.
- Chiffrer ou isoler le stockage offline selon cible Electron/web.
- Tester guards UI et refresh silencieux.

Etat du 17 mai 2026:

- Une boundary d'erreur globale protege l'application contre les crashes React non recuperes.
- Le shell affiche maintenant l'etat d'expiration de session derive du JWT, utile avec les access tokens courts.
- Le build frontend passe.
- Reste a migrer l'access token vers un stockage memoire et a ajouter des tests E2E auth/permissions/offline.

### P2.3 Infra production incomplete

Constats:

- `infra/docker-compose.yml` est local/dev.
- Pas de `infra/docker-compose.prod.yml`.
- Pas de `infra/nginx`, `infra/prometheus`, `infra/grafana`, `infra/loki`.
- Pas de `/ready` ni `/live`; seulement `/health`.
- Pas de metrics Prometheus ni compression HTTP.
- Docker frontend lance Vite dev en conteneur, pas un build statique servi par Nginx.
- Le backend expose un logger Fastify/Pino, mais pas encore de politique de correlation id, retention, masquage des donnees sensibles ou export Loki/Prometheus.

Actions requises:

- Ajouter docker compose prod separe.
- Ajouter reverse proxy, metrics, dashboards, logs.
- Ajouter endpoints `/live`, `/ready`, `/metrics`.
- Servir frontend build statique en production.

### P2.4 Nettoyage repo incomplet

Constats:

- `node_modules/`, `backend/node_modules/`, `frontend/node_modules/` existent dans le workspace.
- `frontend/dist`, `frontend/test-results`, `backend/db/production.db`, `backend/test_output.txt` existent.
- `.gitignore` est minimal et ne couvre pas tous les artefacts temporaires/logs/build/test.
- Aucun `.env.example` n'a ete trouve par `rg --files`.

Actions requises:

- Completer `.gitignore`.
- Ajouter `.env.example`.
- Supprimer/exclure artefacts generes si suivis par git.
- Ne jamais utiliser `backend/db/production.db` comme base SaaS.

Etat du 17 mai 2026:

- `.gitignore` couvre maintenant dependances, logs, builds, resultats de tests, bases locales et caches.
- `.env.example` documente les variables attendues sans secret reel.
- Les artefacts deja presents dans le workspace n'ont pas ete supprimes dans ce lot pour eviter toute perte de contexte local.

## Priorisation recommandee

1. Aligner documentation: multi-tenant enterprise comme cible officielle.
2. Corriger RLS production-grade: role applicatif, `FORCE RLS`, contexte transactionnel, tests PostgreSQL.
3. Propager `tenant_id` dans toutes les ecritures metier restantes et verifier les tables ajoutees apres mai 2026.
4. Ajouter schemas Fastify sur modules critiques.
5. Remplacer les `organization_id` fournis par le client par le contexte acteur, hors cas super-admin explicites.
6. Durcir audit logs append-only.
7. Durcir refresh token anti-reuse/device sessions.
8. Industrialiser sync offline par module pilote.
9. Ajouter observabilite et infra production.
10. Nettoyer repo et ajouter `.env`.
11. Valider PostgreSQL reel avec RLS, puis seulement declarer le socle production-ready.

## Prochaine phase conseillee

Commencer par une phase courte et testable, centree sur le vrai verrou production:

- migration RLS additive et backward-compatible;
- `FORCE ROW LEVEL SECURITY` sur les tables metier ciblees;
- usage transactionnel de `SET LOCAL app.tenant_id` ou helper equivalent;
- tests PostgreSQL RLS cross-tenant;
- aucune rupture d'endpoint existant;
- note de decision dans `docs/DECISIONS.md`.

Ensuite seulement, attaquer le lot schemas Fastify et audit append-only, car ils touchent beaucoup de routes mais ont un risque fonctionnel plus localise que RLS.

## Mise a jour 26 mai 2026 - Catalogue produits MSI

Constats:

- La migration `202605180002_extend_products_msi_model.js` existait deja mais devait etre durcie pour PostgreSQL: contraintes rejouables, backfill des champs historiques et RLS forcee sur les tables normalisees.
- Le backend persistait les champs MSI principaux mais ne renvoyait pas encore `product_channels` et `product_service_capabilities`, exposant un risque de perte de donnees lors d'une edition frontend.
- Le frontend affichait les champs MSI principaux mais utilisait encore un ID fabricant manuel et des filtres limites.
- Le fichier Excel `Exemplaire liste des produits MSI.xlsx` n'a pas ete trouve dans le workspace; l'alignement a donc ete fait sur la liste de champs fournie dans le besoin.

Actions realisees:

- Backfill sans perte: `product_code` depuis `sku`, descriptions depuis `name`/`description`, unite MSI depuis `unit`, stock minimum depuis `reorder_level`.
- Normalisation renforcee: `manufacturers`, `product_service_capabilities`, `product_channels` avec tenant/organisation, FK, index et RLS PostgreSQL `FORCE`.
- API produits enrichie: listing fabricants, creation fabricant idempotente par nom, retour des canaux et capacites dans les produits.
- UI catalogue enrichie: filtres MSI, selection fabricant, affichage canaux/services, preservation des relations lors des editions.

Risques restants:

- Valider la migration sur une base PostgreSQL staging avec donnees historiques reelles.
- Ajouter un importeur controle depuis le fichier Excel MSI lorsqu'il sera present dans le repo.
- Ajouter des catalogues de reference pour les codes service/canal afin d'eviter les variations de casse ou d'orthographe.
