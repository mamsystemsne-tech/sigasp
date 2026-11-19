<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Roadmap Enterprise SaaS SIGASP

Date: 2026-05-26  
Statut: cadrage architecture enterprise, a executer par phases incrementales  
Reference: SIGASP ERP SaaS multi-tenant ONG/pharmacie/logistique

## 1. Synthese executive

SIGASP dispose deja d'un socle solide: backend Fastify modulaire, frontend React/Vite, migrations Knex, RBAC, audit logs, refresh tokens, PostgreSQL cible et SQLite reserve aux tests/offline. Le projet n'est toutefois pas encore declarable SaaS enterprise tant que PostgreSQL reel, RLS, observabilite, gouvernance API, workflows metier et tests critiques ne sont pas uniformement valides.

Point important: la demande mentionne Express, mais le code actuel utilise Fastify. La trajectoire conserve Fastify, car il est deja installe, integre aux schemas, aux plugins et aux tests. Migrer vers Express n'apporterait pas de gain enterprise et augmenterait le risque.

Objectif cible:

- ERP SaaS multi-tenant securise
- PostgreSQL obligatoire en production
- SQLite uniquement pour tests, dev local ou stockage offline embarque
- isolation tenant par backend + RLS PostgreSQL
- API gouvernee, versionnee et documentee
- audit trail complet et append-only
- monitoring production avec logs, metrics, traces et alertes
- monolithe modulaire pret a extractions microservices progressives
- BI/analytics pour achats, stock, finance, pharmacie et bailleurs

## 2. Audit d'architecture

### 2.1 Forces actuelles

- Architecture backend deja modulaire par domaine: auth, products, stock, suppliers, purchases, payments, documents, alerts, reports, sync.
- Separation majoritaire routes/services/repositories.
- Migrations Knex presentes et evolutives.
- PostgreSQL deja cible dans la configuration et Docker.
- Tests backend Vitest existants et recemment valides.
- Frontend React structure autour de pages, composants, services, guards, store et offline.
- RBAC et permissions deja presents.
- Refresh tokens haches et rotation deja amorces.
- Audit plugin et table audit logs presents.
- RLS et helper tenant PostgreSQL deja partiellement poses.
- Mode offline initial: queue locale, sync API, resolution de conflit simple.

### 2.2 Dettes techniques critiques

| Domaine | Dette | Risque | Priorite |
| --- | --- | --- | --- |
| PostgreSQL | Validation runtime complete non systematique sur base reelle | erreurs migration/RLS en production | P0 |
| Multi-tenant | coexistence `tenant_id` / `organization_id` encore hybride | fuite cross-tenant si filtre oublie | P0 |
| RLS | couverture et tests PostgreSQL incomplets | contournement via bug applicatif | P0 |
| API schemas | routes non uniformement documentees avec response schemas | payloads inattendus, contrats flous | P1 |
| Audit | couverture metier incomplete selon module | non-conformite bailleurs | P1 |
| Offline sync | payload permissif, LWW generique, checksum partiel | corruption ou conflits silencieux | P1 |
| Observabilite | pas encore de stack Prometheus/Grafana/Loki complete | incidents difficiles a diagnostiquer | P1 |
| Workflows | achats, inventaires, validations et documents encore partiels | ERP incomplet cote operations | P2 |
| BI | reporting principalement operationnel | pilotage bailleurs limite | P3 |
| Microservices | pas de contrats/outbox pour extraction | extraction future risquee | P4 |

## 3. Architecture cible

### 3.1 Vue logique

```text
Frontend React/Vite
  - auth UI
  - permissions UI
  - offline cache
  - sync indicator
        |
        v
API Fastify monolithe modulaire
  - auth/session
  - RBAC/permissions
  - tenant context
  - validation schemas
  - audit hooks
  - rate limits
        |
        v
PostgreSQL central
  - RLS FORCE
  - migrations additive
  - audit append-only
  - ledgers stock/paiement
  - vues reporting
        |
        v
Observability + BI
  - Prometheus
  - Grafana
  - Loki
  - dashboards metier
```

### 3.2 Monolithe modulaire cible

Chaque module backend doit respecter:

- `routes.js`: couche HTTP uniquement
- `service.js`: regles metier et orchestration
- `repository.js`: acces donnees uniquement
- `schemas.js` ou schema central: validation entree/sortie
- `*.spec.js`: tests unitaires et integration

Modules cibles:

- `identity`: auth, sessions, refresh tokens, users
- `tenant`: organizations, tenant settings, subscriptions
- `catalog`: products, manufacturers, product categories
- `procurement`: purchase requests, quotes, purchases, approvals
- `inventory`: stock entries, warehouses, transfers, inventories, disposal
- `finance`: payments, budgets, ledgers, reconciliation
- `documents`: metadata, retention, exports, preuves bailleurs
- `alerts`: rules, notifications, escalations
- `sync`: devices, queue, conflicts, idempotency
- `audit`: audit logs, evidence, exports
- `reporting`: dashboards, KPIs, BI views
- `governance`: API keys, webhooks, OpenAPI, quotas

## 4. Modele de donnees cible

### 4.1 Regles globales

- `tenant_id UUID NOT NULL` sur toute table metier en PostgreSQL.
- `organization_id` conserve tant que la compatibilite historique l'exige, mais derive serveur uniquement.
- RLS activee et forcee sur toutes les tables metier.
- `created_at`, `updated_at`, `created_by`, `updated_by` sur les tables modifiables.
- `deleted_at` pour soft delete la ou les audits/metiers l'exigent.
- FKs explicites sur toutes les references critiques.
- Index tenant + recherche metier sur chaque table volumineuse.
- Aucune source SaaS principale en SQLite.

### 4.2 Tables coeur

- `organizations`
- `users`
- `roles`
- `permissions`
- `refresh_tokens`
- `audit_logs`
- `products`
- `manufacturers`
- `product_channels`
- `product_service_capabilities`
- `suppliers`
- `warehouses`
- `stock_entries`
- `stock_ledger`
- `purchase_requests`
- `purchase_orders` / `purchases`
- `purchase_items`
- `payments`
- `payment_ledger`
- `documents`
- `alerts`
- `device_registry`
- `sync_batches`
- `sync_conflicts`
- `api_keys`
- `webhooks`

### 4.3 Contraintes metier a standardiser

- `UNIQUE (tenant_id, sku)` ou `UNIQUE (tenant_id, organization_id, sku)` sur produits.
- `UNIQUE (tenant_id, code)` sur fournisseurs, entrepots et projets.
- `CHECK (quantity > 0)` sur mouvements quantitatifs.
- `CHECK (amount >= 0)` sur montants.
- Statuts controles par enum applicatif + contraintes DB si stable.
- Idempotency keys sur sync, paiements, webhooks et exports.

## 5. Securite enterprise

### 5.1 OWASP

- Schemas Fastify stricts sur toutes les routes: `params`, `querystring`, `body`, puis `response`.
- `additionalProperties: false` sur les ecritures.
- Sanitation ciblee, sans mutation destructive des payloads metier.
- Rate limits differencies: global, auth, exports, sync, webhooks.
- CORS strict par environnement.
- Helmet active en production avec CSP adaptee au frontend.
- Anti mass assignment par DTO explicites.
- Erreurs standardisees sans details internes.

### 5.2 Authentification

- Access token court.
- Refresh token httpOnly, `sameSite=strict`, `secure` en production.
- Rotation systematique.
- Detection reuse et invalidation de famille.
- Device/session tracking.
- Logout serveur + cookie clear.
- Revocation admin par utilisateur, session ou device.

### 5.3 RBAC/ABAC

RBAC cible:

- `SUPER_ADMIN`
- `ORG_ADMIN`
- `PROCUREMENT`
- `FINANCE`
- `PHARMACY`
- `WAREHOUSE`
- `AUDITOR`
- `VIEWER`

Permissions par module:

- `module:read`
- `module:create`
- `module:update`
- `module:delete`
- `module:export`
- `module:approve`
- `module:admin`

ABAC a ajouter progressivement:

- restriction par organisation
- restriction par projet/bailleur
- restriction par entrepot
- restriction par type document sensible
- restriction lecture seule pour audit

### 5.4 Audit trail

Evenements obligatoires:

- login, refresh, logout
- changement mot de passe
- creation/modification/suppression metier
- changement roles/permissions
- export donnees
- sync batch, conflit, resolution
- paiement cree/annule
- reception achat
- ajustement/inventaire stock
- document sensible consulte/telecharge

Exigences:

- append-only
- horodatage serveur
- `tenant_id`, `organization_id`, `user_id`, `request_id`, `ip_address`, `user_agent`
- hash optionnel de payload pour preuve d'integrite
- export bailleur controle par permission

## 6. Migration PostgreSQL-only

### Phase PG-0: inventaire

- Lister toutes les migrations SQLite-specific.
- Identifier les colonnes sans `tenant_id`.
- Identifier les FKs manquantes.
- Identifier les index absents.
- Rejouer migrations sur PostgreSQL vierge.

### Phase PG-1: compatibilite

- Rendre chaque migration idempotente quand possible.
- Ajouter guards PostgreSQL vs SQLite uniquement pour tests.
- Interdire `DATABASE_URL` SQLite en production.
- Ajouter test de boot PostgreSQL en CI.

### Phase PG-2: RLS

- Activer RLS + `FORCE ROW LEVEL SECURITY`.
- Utiliser `SET LOCAL app.tenant_id` dans chaque transaction API.
- Ajouter tests cross-tenant PostgreSQL.
- Utiliser un role applicatif non-owner.

### Phase PG-3: performance

- Index composés par tenant et statut/date.
- `EXPLAIN ANALYZE` sur dashboard, reports, sync, stock.
- Pagination obligatoire sur listes volumineuses.
- Vues matérialisées ou tables analytics si besoin.

## 7. Workflows metier a industrialiser

### Achats

- demande d'achat
- validation multi-niveaux
- consultation fournisseurs
- comparaison devis
- commande
- reception partielle/totale
- rapprochement facture/paiement
- audit bailleur

### Stock / inventaire

- entree
- sortie
- transfert interne
- transfert inter-entrepot
- inventaire cyclique
- ajustement avec justification
- quarantaine/expiration
- destruction/donation/retour

### Paiements / finance

- paiement propose
- validation finance
- paiement effectue
- rapprochement bancaire
- export finance
- controle depassement budget

### Documents

- document lie a module/entity
- statut validation
- retention
- hash integrite
- permissions par type

### Alertes

- seuil stock
- rupture imminente
- peremption
- retard livraison
- paiement en retard
- anomalie sync

## 8. API governance

### Standards

- Prefixe versionne cible: `/api/v1`.
- Conserver `/api` en compatibilite pendant migration.
- OpenAPI genere et publie.
- Chaque route documentee avec auth, permissions, schemas, codes erreurs.
- Idempotency-Key obligatoire pour paiements, sync, imports et webhooks.
- Correlation ID entrant/sortant.

### API publique / integrations

- API keys hachees.
- Scopes par module.
- Quotas par tenant.
- Webhooks signes.
- Replay protection sur webhooks.
- Journalisation des appels integration.

### Contract tests

- Tests sur OpenAPI.
- Snapshots de schemas critiques.
- Tests de non-regression sur permissions.

## 9. Observabilite et monitoring

### Endpoints

- `/live`: processus vivant.
- `/ready`: DB, migrations, dependances critiques.
- `/health`: synthese humaine.
- `/metrics`: format Prometheus.

### Logs

- Pino JSON.
- `request_id`, `tenant_id`, `user_id`, `route`, `status_code`, `duration_ms`.
- Redaction secrets: authorization, cookies, refresh tokens, passwords.
- Export Loki.

### Metrics

- latence HTTP par route
- taux erreurs 4xx/5xx
- connexions DB
- duree requetes DB
- profondeur sync queue
- conflits sync
- logins echoues
- exports
- paiements
- ruptures stock

### Dashboards

- Sante API
- Sante DB
- Securite/auth
- Sync offline
- Operations stock
- Achats/paiements
- SLA tenant

## 10. CI/CD

Pipeline minimal:

1. install dependencies
2. lint/format
3. unit tests
4. integration tests SQLite
5. integration tests PostgreSQL
6. migration check up/down sur PostgreSQL
7. frontend build
8. container build
9. security scan dependencies
10. SBOM
11. deploy staging
12. smoke tests
13. promote production

Environnements:

- local dev
- CI ephemeral
- staging PostgreSQL
- production

Regles:

- migrations additives par defaut
- rollback documente
- secrets via vault/CI secrets
- images Docker immuables taggees par commit
- healthcheck obligatoire avant bascule trafic

## 11. Kubernetes / Docker cible

### Docker production

- backend image non-root
- frontend servi statiquement via Nginx
- variables runtime separees
- healthchecks
- logs stdout JSON

### Kubernetes

- `Deployment` API
- `Deployment` frontend
- `Service` API/frontend
- `Ingress` TLS
- `Secret` pour credentials
- `ConfigMap` pour config non sensible
- `NetworkPolicy`
- `PodDisruptionBudget`
- `HorizontalPodAutoscaler`
- `CronJob` backups/verifications

## 12. BI et analytics

### Couches

- Operationnel: tables metier normalisees.
- Reporting: vues SQL `v_*`.
- Analytics: schemas ou tables agregats.
- BI: dashboards Grafana/Metabase/Superset selon choix futur.

### KPIs

- taux rupture stock
- delai moyen approvisionnement
- delai moyen reception
- taux paiement en retard
- valeur stock par entrepot
- produits proches expiration
- performance fournisseur
- budget consomme par projet/bailleur
- taux conflits sync
- disponibilite API par tenant

### Gouvernance donnees

- dictionnaire de donnees
- definition officielle des KPIs
- historisation des dimensions critiques
- exports audites
- anonymisation si donnees personnelles

## 13. Trajectoire microservices progressive

Ne pas extraire prematurement. Avant extraction:

- module stable
- contrat API stable
- tests solides
- donnees bien bornees
- outbox/event log
- observabilite mature

Ordre recommande:

1. `analytics-service`: faible risque transactionnel.
2. `notification-service`: alerts, emails, webhooks.
3. `document-service`: stockage fichiers, hash, retention.
4. `sync-service`: si volume offline devient massif.
5. `billing-service`: si SaaS commercial multi-plans exige isolation.

Communication cible:

- REST synchrone pour commandes utilisateur.
- Outbox + events pour propagation asynchrone.
- Idempotence obligatoire cote consommateurs.

## 14. Plan de refactoring par priorite

### P0 - Verrou production

- Valider boot complet PostgreSQL.
- Interdire SQLite en production.
- Finaliser RLS + tests PostgreSQL cross-tenant.
- Verifier `tenant_id` sur tables metier.
- Harmoniser `tenant_id`/`organization_id`.
- Ajouter `/live`, `/ready`, `/metrics`. Etat: socle applicatif ajoute le 2026-05-26, dashboards infra encore a livrer.
- Ajouter redaction logs sensibles.

### P1 - Securite et gouvernance API

- Schemas Fastify complets sur toutes les routes.
- Response schemas sur endpoints critiques.
- OpenAPI.
- CSRF strategy pour refresh cookie si necessaire.
- Rate limits par route.
- Audit logs sur exports, documents, sync, permissions.
- API keys scopes/quotas.
- MFA TOTP pour comptes sensibles. Etat: endpoints backend et enforcement login ajoutes le 2026-05-26, politique d'obligation par role a definir.

### P2 - Offline industriel

- Device registry obligatoire.
- Idempotency key robuste.
- Checksums.
- Versioning entite.
- Resolution conflits par module.
- Retry/backoff standard.
- Tests sync multi-device.

### P3 - Workflows ERP

- Approvals achats.
- Inventaires cycliques.
- Receptions avancees.
- Paiements valides finance.
- Documents preuves bailleurs.
- Alertes parametrees.
- Moteur de transitions reutilisable. Etat: socle ajoute le 2026-05-26 et branche sur les statuts achats.

### P4 - Observabilite/ops

- Stack `infra/nginx`, `prometheus`, `grafana`, `loki`.
- Dashboards techniques.
- Dashboards metier.
- Runbooks incidents.
- Backups/restores testes.

### P5 - BI/analytics

- Dictionnaire KPI.
- Vues analytics.
- Exports controles.
- Dashboards bailleurs.
- Anonymisation/pseudonymisation si besoin.

### P6 - Microservices progressifs

- Outbox pattern.
- Event catalog.
- Extraction analytics puis notifications.
- Contract tests inter-services.
- Kubernetes hardening.

## 15. Tests automatises cibles

### Backend

- Unit services: auth, RBAC, stock, achats, paiements, sync.
- Integration API: CRUD et workflows.
- PostgreSQL RLS: cross-tenant, role non-owner.
- Migrations: up/down sur DB vierge et DB historique.
- Security: mass assignment, brute force, permissions.
- Audit: immutabilite et couverture evenements.
- Sync: idempotence, conflits, retry.

### Frontend

- Build.
- Tests composants critiques.
- E2E login/navigation.
- E2E permissions UI.
- E2E offline queue.
- E2E produit/stock/achat/paiement.

### Qualite cible

- 80% couverture backend critique.
- Tests PostgreSQL obligatoires avant release.
- Aucun endpoint critique sans test permission.

## 16. Criteres de sortie enterprise-ready

- PostgreSQL staging valide avec migrations completes.
- RLS activee/forcee et testee.
- Aucun secret committe.
- Refresh token rotation/reuse teste.
- Audit append-only teste.
- OpenAPI publiee.
- `/live`, `/ready`, `/metrics` actifs.
- Dashboards Grafana disponibles.
- Logs sensibles redactes.
- Backups/restores testes.
- Workflows achat-stock-paiement valides E2E.
- Sync offline testee multi-device.
- Runbook production disponible.
