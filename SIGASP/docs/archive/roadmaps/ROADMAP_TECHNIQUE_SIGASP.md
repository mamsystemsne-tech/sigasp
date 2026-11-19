<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Roadmap technique SIGASP

**Date**: 2026-05-26
**Statut**: base fonctionnelle solide, maturité entreprise incomplète
**Objectif**: convertir SIGASP en plateforme ERP SaaS multi-tenant sécurisée, observable, compatible PostgreSQL et industrialisable.

---

## 1. Synthèse exécutive

### Verdict global

SIGASP dispose aujourd’hui d’une base technique cohérente et d’un socle métier utile pour un ERP modulaire. La qualité du code est bonne sur les zones métier fondamentales, et la base de tests est déjà significative.

### État mesuré

- Backend : **14 suites passées / 57 tests passés** via `npm --prefix backend test`
- Frontend : build production **réussi** via `npm --prefix frontend run build`
- PostgreSQL production : **non validé en environnement réel** dans cette session
- RLS / observabilité / gouvernance API : **maturité intermédiaire**, à professionnaliser

### Position cible

Le projet doit évoluer vers un **monolithe modulaire**, avec une séparation stricte des responsabilités, une **isolation multi-tenant forte**, une **base PostgreSQL obligatoire en production**, une **observabilité de bout en bout**, une **governance API explicite**, et une trajectoire **microservices progressive** sans rupture métier.

---

## 2. Audit d’architecture

### 2.1 Ce qui est bon

- backend modulaire avec séparation `routes/services/repositories`
- frontend structuré et production-ready
- sécurité existante autour de JWT, RBAC, cookies, rate limiting, helmet
- migrations et seeds configurées
- audit plugin et refresh token hardening déjà partiellement en place
- tests backend riches et intégration fonctionnelle
- Docker compose disponible

### 2.2 Constats de dette technique

#### A. Ambiguïté du périmètre multi-tenant

Le code et les migrations évoluent vers un modèle multi-tenant, alors que certaines décisions historiques et certaines spécifications documentaires conservent encore une posture single-tenant ou ambiguë.

**Impact** :
- risque de divergence entre le modèle de données et les règles métier
- risques de filtres incohérents sur les requêtes
- complexité inutile si le périmètre n’est pas clarifié

#### B. Diffusion de la logique tenant

Le projet mélange progressivement `organization_id` et `tenant_id`. Le code a bien introduit des garde-fous, mais le modèle final doit être normalisé.

**Impact** :
- coûts de maintenance
- risques d’oubli de filtres
- confusion sur la source de vérité

#### C. Modules partiellement branchés

Certains modules existent dans l’arborescence et dans les migrations mais ne sont pas réellement exposés ou utilisés de façon complète.

**Impact** :
- dette de maintenance
- complexité de migration
- surface de schéma inutilisée

#### D. Observabilité insuffisante

Le projet dispose de logs applicatifs et d’un healthcheck basique, mais pas encore d’un plan complet de métriques, traces, alertes et SLO.

#### E. Gouvernance API non totalement formalisée

Les routes disposent de validations et d’un RBAC, mais la gouvernance doit être centralisée avec versionnage, contract tests, conventions de sécurité, et règles d’exposition publique.

#### F. Production PostgreSQL non validée en environnement réel

La validation actuelle repose surtout sur les tests et la logique applicative. Le passage à PostgreSQL en production doit être confirmé par des scénarios réels de migration, RLS, perf et observabilité.

---

## 3. Architecture cible recommandée

### 3.1 Architecture globale

```text
[Browser / Web App]
        |
        v
[Frontend React + Vite]
        |
        v
[API Gateway / Fastify monolithe modulaire]
        |
        +--> Auth / RBAC / Sessions
        +--> Modules métier (achats, stock, fournisseurs, paiements, documents, audit, reporting)
        +--> Sync / offline
        +--> Governance / API keys / webhooks
        |
        v
[PostgreSQL primary]
        |
        +--> RLS
        +--> triggers
        +--> audit append-only
        +--> indexes analytiques
        |
        v
[Observability stack]
  - metrics
  - logs
  - traces
  - alerts
  - dashboards
```

### 3.2 Principe de découpage

Le backend doit rester un **monolithe modulaire**, avec des frontières métiers claires :

- `auth`
- `organizations`
- `products`
- `stock`
- `purchases`
- `payments`
- `documents`
- `alerts`
- `reports`
- `sync`
- `audit`
- `api-governance`

Chaque module doit respecter :

- `routes`
- `services`
- `repositories`
- `schemas`
- `tests`

### 3.3 Cible d’évolution microservices progressive

Sans casser le runtime actuel, la trajectoire doit être :

1. monolithe modulaire
2. extraction des flux non critiques
3. service `analytics` séparé
4. service `documents` ou `notifications`
5. service `billing` / `workflows` si nécessaire

Chaque extraction doit être pilotée par un **bounded context**, un **contrat API stable**, et un **outbox** fiable.

---

## 4. Modèle de données cible

### 4.1 Règles de base

- PostgreSQL obligatoire en production
- SQLite réservé au développement local et à l’offline embarqué
- clé de partitionnement multi-tenant via `tenant_id`
- `organization_id` conservé pour compatibilité historique, mais son usage doit être standardisé
- toutes les tables métier doivent être protégées par RLS
- les tables d’audit doivent être **append-only**

### 4.2 Tables clés

#### Tenant / organisation

- `tenants`
- `organizations`
- `users`
- `roles`
- `permissions`
- `user_role_assignments`

#### Core métier

- `products`
- `product_categories`
- `suppliers`
- `purchase_orders`
- `purchase_order_items`
- `stock_entries`
- `stock_movements`
- `warehouses`
- `warehouse_locations`
- `warehouse_transfers`
- `payments`
- `documents`
- `alerts`
- `audit_logs`
- `refresh_tokens`
- `sync_batches`
- `sync_events`
- `sync_conflicts`
- `api_keys`
- `webhooks`

### 4.3 Contraintes recommandées

- `UNIQUE (tenant_id, organization_id, sku)` sur les produits
- `CHECK (quantity >= 0)` sur les mouvements de stock
- `FOREIGN KEY` sur toutes les références critiques
- `NOT NULL` sur les colonnes métier essentielles
- `created_at`, `updated_at`, `deleted_at` sur les tables métier critiques
- `created_by`, `last_modified_by` systématiques pour l’audit

---

## 5. Sécurité renforcée

### 5.1 Sécurité applicative

#### Recommandations prioritaires

1. **Séparer strictement accès interne / accès client**
2. **Signer et chiffrer les secrets via l’environnement**
3. **Centraliser la validation au plus bas niveau (HTTP + service + DB)**
4. **Refuser explicitement les champs non autorisés**
5. **Mettre en place des politiques de privilèges minimaux**

### 5.2 Auth et sessions

- access tokens courts
- refresh tokens rotatifs
- cookie `httpOnly`, `Secure`, `SameSite=Strict`
- révocation globale sur suspicion de rejeu
- volatilisation des sessions sur anomalie

### 5.3 Multi-tenant sécurisé

- `tenant_id` injecté côté serveur uniquement
- aucune confiance dans les payloads client pour la portée tenant
- RLS sur toutes les tables métier
- `FORCE ROW LEVEL SECURITY` sur les tables sensibles
- politique d’accès par rôle au niveau `auth` et `database`

### 5.4 OWASP

- validation stricte des payloads
- protection CSRF côté cookies
- rate limiting par route et par rôle
- anti-enumeration sur l’authentification
- journaux de sécurité structurés
- vérification des headers de sécurité
- protection contre le mass assignment

### 5.5 Auditabilité

- `audit_logs` append-only
- traçabilité des mutations, authentifications, refresh, accès aux données sensibles
- corrélation par `request_id`, `tenant_id`, `user_id`, `ip`, `user_agent`

---

## 6. PostgreSQL : stratégie de migration

### 6.1 Objectif

Migrer complètement le runtime de production vers PostgreSQL, en conservant SQLite uniquement pour le développement local et l’offline client.

### 6.2 Plan de migration

#### Phase 1 — Préparation

- standardiser les migrations autour d’un schéma versionné
- supprimer la dépendance implicite à SQLite pour les flows critiques
- préparer les rôles et politiques RLS
- créer un environnement PostgreSQL de test stable

#### Phase 2 — Migration applicative

- forcer l’usage de PostgreSQL pour les routes critiques
- vérifier la propagation correcte de `tenant_id`
- appliquer `FORCE ROW LEVEL SECURITY`
- sécuriser la persistance des refresh tokens

#### Phase 3 — Validation prod

- benchmarks query et index
- test de reprise après incident
- tests de failover
- validation des permissions et des audits

### 6.3 Recommandations SQL

- utiliser `set_config('app.tenant_id', ..., true)` pour le contexte RLS
- activer `FORCE ROW LEVEL SECURITY` sur les tables métier
- créer des vues de lecture sécurisées si nécessaire
- créer des triggers de cohérence et d’append-only

---

## 7. Monitoring & observabilité

### 7.1 Objectifs

- détecter les incidents avant impact utilisateur
- tracer les performances par module
- rendre l’API diagnosable en production
- suivre les anomalies de sécurité et l’usage des données

### 7.2 Composants recommandés

- logs structurés JSON
- métriques Prometheus
- traces OpenTelemetry
- dashboards Grafana
- alerting sur SLO
- healthchecks liveness / readiness
- traces de corrélation `request_id`

### 7.3 KPI recommandés

- latence p95 CRUD métier
- taux d’erreurs 4xx / 5xx
- taux de succès des synchronisations offline
- taux de conflits sync
- duplication de refresh tokens / rejets de session
- consommation DB et index hit ratio
- taux d’échec des jobs d’audit et de notification

### 7.4 Alertes critiques

- taux d’erreur > seuil sur les routes critiques
- échec répété du refresh token
- désynchronisation de la file offline
- anomalies RLS / accès cross-tenant
- saturation CPU / mémoire / connexions DB

---

## 8. Gouvernance API

### 8.1 Politique recommandée

- versionnage explicite des API (`/v1`) pour toutes les routes publiques
- conventions de nommage identiques sur backend et frontend
- schémas contractuels versionnés
- lifecycle de dépréciation documenté
- règles d’authentification uniformes

### 8.2 Contrôles de gouvernance

- `OpenAPI` généré depuis les routes
- validation schema pour chaque route critique
- tests de contrat pour les endpoints externes
- quota et rate limiting par client
- rotations et révocation des API keys
- journaux d’usage par tenant et par client

### 8.3 Recommandations spécifiques

- publier un catalogue des endpoints par domaine
- séparer les endpoints publics / internes / partenaires
- tracer les usages du module `sync`, `webhooks`, `api-keys`, `integrations`

---

## 9. CI/CD et industrialisation

### 9.1 Pipeline recommandé

1. `lint` et `format`
2. tests unitaires et intégration backend
3. build frontend
4. migration DB smoke test
5. sécurité SAST / dependency audit
6. container build
7. déploiement canary
8. rollback automatisé

### 9.2 Environnements

- local dev
- CI / test
- staging
- production

### 9.3 Qualité à imposer

- couverture minimale cible sur routes critiques
- tests de régression sur auth / multi-tenant / sync / stock
- vérification de l’observabilité dans chaque environnement
- tests de migration sur base de données dédiée

### 9.4 Containerisation

- images immutables
- tags versionnés
- santé liveness / readiness
- configuration explicite via variables d’environnement
- secrets injectés hors dépôt

---

## 10. Frontend / backend target structure

### 10.1 Frontend

- `src/features/*` ou `src/modules/*` avec boundaries explicites
- états centralisés par domaine
- fetch clients standardisés
- gestion de session et refresh centralisée
- gestion claire du mode offline / sync

### 10.2 Backend

- `src/modules/*` comme unité de livraison
- `src/common/*` pour l’infrastructure transversale
- `src/plugins/*` pour plugins noyau
- `src/services/*` uniquement si nécessaire, sinon rester dans les modules

### 10.3 Architecture de séparation recommandée

- `api` : transports et validation
- `service` : règles métier
- `repository` : persistance
- `domain` : objets métier / invariants
- `infra` : DB, cache, observabilité, secrets

---

## 11. Optimisation des performances

### 11.1 Priorités

- indexer les colonnes tenant / organization / created_at
- analyser les requêtes les plus fréquentes
- limiter les chargements N+1 sur les listes
- paginer systématiquement les endpoints de liste
- réduire les charges de dashboard via vues matérialisées ou agrégats

### 11.2 Recommandations DB

- index composite `(tenant_id, organization_id, updated_at)`
- index sur `supplier_id`, `purchase_id`, `product_id`, `warehouse_id`
- index sur `status`, `created_at`, `deleted_at`
- partitionnement logique par tenant si nécessaire à grande échelle

### 11.3 Recommandations API

- cache côté lecture pour les référentiels statiques
- pagination et sélection de champs
- compression des payloads si volume important
- stratégie de toasts et invalidation UI côté frontend

---

## 12. Roadmap de livraison

### Phase 0 — Stabilisation (1-2 semaines)

- clarifier le périmètre multi-tenant
- normaliser `tenant_id` / `organization_id`
- verrouiller les modules orphelins
- finaliser la gouvernance des migrations

### Phase 1 — Sécurité et PostgreSQL (2-4 semaines)

- valider PostgreSQL prod
- appliquer RLS stricte
- renforcer audit append-only
- finaliser refresh tokens et sessions

### Phase 2 — Observabilité et gouvernance (2-3 semaines)

- ajouter metrics / traces / logs structurés
- publier la spec OpenAPI
- construire les dashboards et alertes

### Phase 3 — Industrialisation (2-4 semaines)

- pipeline CI/CD complet
- jobs de migration et rollback
- tests E2E multiscénarios
- playbooks de runbook

### Phase 4 — Scalabilité progressive (4+ semaines)

- extractions microservices ciblées
- BI / analytics séparé
- data lake / reporting durable
- modules de workflows avancés

---

## 13. Références et preuves vérifiées

### Vérifications exécutées dans cette session

- `npm --prefix backend test` → **EXIT_CODE: 0**, **14 suites passées**, **57 tests passés**
- `npm --prefix frontend run build` → **EXIT_CODE: 0**, build Vite réussi

### Points non validés dans cette session

- exécution réelle d’un cluster PostgreSQL de production
- validation end-to-end de RLS sur base PostgreSQL réelle
- charge/performance en production
- déploiement Docker/Kubernetes réel

---

## 14. Recommandation finale

SIGASP est **bien parti** mais pas encore **enterprise-ready**. La priorité est de verrouiller le périmètre multi-tenant, finaliser l’exigence PostgreSQL, renforcer l’observabilité et formaliser la gouvernance API. Le projet est prêt pour une **phase de durcissement ciblée**, puis pour une **industrialisation progressive**.

### Priorité immédiate

1. clarifier le modèle `tenant_id` / `organization_id`
2. verrouiller la stratégie PostgreSQL et RLS
3. compléter observabilité + SLO
4. formaliser la gouvernance API
5. faire passer la CI/CD et les tests E2E au niveau entreprise
