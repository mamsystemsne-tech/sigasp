<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Audit SIGASP - Rapport Complet
**Date**: 22 avril 2026  
**Statut**: Projet structuré, compilé, runtime non validé  
**Verdict global**: 🟠 **JAUNE** - Bonnes bases, problèmes d'architecture à clarifier

---

## 1. ✅ Points Forts

### 1.1 Architecture modulaire bien structurée
- **Backend**: Patterns routes/service/repository appliqués correctement
- **Frontend**: Pages, services, stores organisés logiquement
- **Séparation des préoccupations**: DB, Auth, Validation, Erreurs centralisées
- **Cohérence**: Même structure dans tous les modules (products, stock, suppliers, purchases, payments)

### 1.2 Authentification et RBAC solides
- JWT avec secrets configurables
- 3 rôles (ADMIN, MANAGER, AGENT) avec permissions granulaires
- Guards `requirePermission` appliqués systématiquement aux routes
- Frontend valide les permissions avant affichage

### 1.3 Couche métier correcte
- **Produits**: SKU validé, unicité garantie, calcul dynamique du stock
- **Stock**: Entrées/sorties avec raison, opération, métadonnées
- **Achats**: Commandes, lignes, réception partielle/complète
- **Paiements**: Liés aux achats, montants contrôlés
- **Dashboard**: Agrégats analytiques (totaux, comptes)

### 1.4 Synchronisation offline-first preparée
- `sql.js` en frontend pour base locale SQLite
- File `sync_queue` avec statut (pending, syncing, synced, conflict, failed)
- Idempotence par `operationId`
- Détection de conflits par timestamp (`last-write-wins`)
- Résolution interactive (garder local ou serveur)

### 1.5 Tests présents
- Tests unitaires: auth, rbac, stock, payments, purchases, sync
- Tests d'intégration: API modules
- E2E frontend: Playwright (app.e2e, errors.e2e)
- Tous les tests Vitest passent localement

### 1.6 Docker et déploiement
- `docker-compose.yml` avec PostgreSQL, API, Frontend
- Scripts d'init BD: `npm run db:init`
- Build frontend: `npm run frontend:build`
- Vérification qualité: `npm run quality`

---

## 2. ⚠️ Problèmes Majeurs

### 2.1 🔴 CONFLIT ARCHITECTURE: Single-tenant vs Multi-tenant

**Problème**:
- README et cahier des charges → **V1 single-tenant**
- Code backend et migrations → **Multi-tenant** (organizationId partout)
- Migration V5 → Ajoute table `organizations` + modifie 15+ tables

**Impact**:
- Incertitude sur le périmètre réel
- Risque d'abandonner organizations une fois deployé
- Code sur-compliqué si on veut vraiment single-tenant
- Seeds de test créent une org fictive (mauvais signal)

**Decisions.md dit** (2026-04-02):
> "Retirer le multi-tenant du perimetre immediat de la V1"

**Mais migrations V5 dit** (2026-04-05):
> Ajoute organisations + references multi-tenant partout

**Recommandation**:
- ✅ **Clarifier IMMÉDIATEMENT** si V1 = single-tenant ou multi-tenant
- Si single-tenant: Révertir migrations V4-V5, supprimer organizationId du code
- Si multi-tenant: Actualiser DECISIONS.md et CAHIER_DES_CHARGES.md

---

### 2.2 🔴 MODULES ORPHELINS NON UTILISÉS

**Modules en src/modules/** mais **pas enregistrés** dans app.js:
- `organizations/` → Enregistré ✅
- `projects/` → Enregistré ✅
- `warehouse-transfers/` → **❌ Pas en app.js**
- `internal-transfers/` → **❌ Pas en app.js**
- `inventory/` → **❌ Pas en app.js**
- `stock-disposal/` → **❌ Pas en app.js**
- `stocks/` → **❌ Pas en app.js**

**Tables créées mais endpoints inexistants**:
- `warehouses`, `warehouse_locations`, `warehouse_transfers` + items
- `internal_transfers` + items
- `stock_disposal_requests` + items
- `stock_by_location`
- `projects` (partiellement)

**Impact**:
- Tables "mortes" dans BD
- Migration lourde pour V1 simple
- Confusion: code existe mais n'est pas utilisé
- Risque de dette technique

**Recommandation**:
- ✅ Nettoyer migrations: créer V3-clean qui **supprime** les tables inutilisées
- ✅ Ou documenter clairement: "Phase 2 (non implémentée)"
- ✅ Supprimer répertoires inutilisés dans src/modules/

---

### 2.3 🟠 MIGRATIONS FRAGILES

**Problèmes**:
1. Migration V1: `createTableIfMissing()` → Crée les tables seulement si absentes
   - **Risque**: Rejouer la migration = pas d'erreur mais état inconsistant possible
   - **Pas idempotente** en cas d'altération partielle
   
2. Migration V5: `await knex.schema.alterTable()` sans vérifier existence colonne
   - Rejeu = erreur "column already exists"
   - Pas robuste aux rollback+upgrade

3. Tables ENUMS (`user_role`, `purchase_status`, etc.)
   - Pas de versionning
   - Si on ajoute un rôle → DB panic

**Recommandation**:
- ✅ Rendre V1 vraiment idempotente (vérifier colonnes, pas juste tables)
- ✅ Vérifier colonnes avant ALTER TABLE en V5
- ✅ Documenter stratégie de migration pour ENUM (backward compat)

---

### 2.4 🟠 FRONTEND INCOMPLETS

**Pages partiellement implémentées**:

| Page | Fonctionnalité | État |
|------|-----------------|------|
| **Products** | Créer | ✅ Complète |
| | Éditer | ⚠️ UI exist, pas testé |
| | Supprimer | ⚠️ UI exist, pas testé |
| **Stock** | Créer entrée/sortie | ✅ Complète |
| | Consulter détails | ⚠️ Partiel |
| **Suppliers** | CRUD | ⚠️ À compléter |
| **Purchases** | Créer | ✅ Formulaire présent |
| | Recevoir | ⚠️ Formulaire loose |
| | Éditer/Supprimer | ⚠️ À valider |
| **Payments** | Créer/Lister | ✅ Basique |
| | Éditer | ❌ Non implémenté |
| **Users** | Admin CRUD | ✅ Présent |

**Composants répétitifs**:
- `FormCard.jsx`, `DataTable.jsx`, `DetailPanel.jsx` → Bien conçus
- Mais **tests E2E élémentaires** (app.e2e.spec.js, errors.e2e.spec.js)
  - Testent surtout happy path
  - Pas de tests: validation métier, conflits offline, permissions frontend

**Recommandation**:
- ✅ Terminer formulaires CRUD (édition, suppression)
- ✅ Étendre E2E: conflits, permissions, erreurs validations
- ✅ Tester offline sync: changements + reconciliation

---

### 2.5 🟠 STRATÉGIE SYNC BASIQUE

**Implémentation actuelle**:
- Conflit détecté par: `last-write-wins` (timestamp comparison)
- Résolution: UI propose "garder local" (rejeu) ou "garder serveur" (abandon)

**Limitations**:
1. **Pas de détails de conflit champ-par-champ**
   - Utilisateur voit 2 JSON bruts
   - Impossible de "prendre le nom du serveur mais la date locale"

2. **Pas de retry exponential**
   - Code cherche `isNonRetryableFailure()` mais logique trop simple
   - Pattern "deja", "validation" → Mais si erreur réseau temporaire? Bug?

3. **Pas de conflict log user-friendly**
   - Impossible de voir pourquoi une op a été rejetée
   - Audit trail limité

4. **Idempotence par `operationId` seulement**
   - Si operationId collision? Peu probable mais pas sécurisé
   - Pas de hash de payload pour éviter false duplicates

**Recommandation**:
- ✅ Ajouter merge strategy plus fine (optionnel pour V1, noter en TODO)
- ✅ Implémenter retry exponential + backoff
- ✅ Log structuré de conflits (table `sync_conflicts`)
- ✅ Considérer opérationType + recordId + hash payload comme clé unique

---

### 2.6 🟠 VALIDATION PARTIELLE

**Backend**:
- Zod schemas: produits, achats, paiements, sync ✅
- Mais **pas d'ajout de constraints SQL** (CHECK, UNIQUE en double)
- Exemple: `sku` unique en application, **mais pas de UNIQUE(sku, organization_id)** en V5

**Frontend**:
- Validation Zod côté React Query ✅
- Mais **erreurs serveur pas partagées avec le client** (sauf message texte)
- Impossible de valider "ce SKU existe déjà" côté frontend avant POST

**Recommandation**:
- ✅ Ajouter contraintes SQL (UNIQUE, CHECK, FOREIGN KEY)
- ✅ Endpoint `/api/validation/:table/:field/:value` pour vérifier existance
- ✅ Partager schémas Zod frontend/backend (package partagé ou mirror)

---

### 2.7 🟡 DOCUMENTATION PARTIELLE

**Existe et bon**:
- README.md ✅
- CONTEXT.md ✅
- CAHIER_DES_CHARGES.md ✅
- ARCHITECTURE.md ✅
- DECISIONS.md ✅

**Manque**:
- ❌ Guide de déploiement production détaillé
- ❌ Schema sync (flux frontend → API → BD)
- ❌ Matrice RBAC complète par rôle/module
- ❌ Checklist E2E test manual
- ❌ Guide offline: quand sync, quand rejeu, conflits résolution
- ❌ Guide d'ajout d'un nouveau module
- ❌ Stratégie de logging/monitoring

**Recommandation**:
- ✅ Générer docs TODO du project tracker
- ✅ Ajouter INTEGRATION_GUIDE.md pour devs
- ✅ Ajouter RUN_LOCALLY.md pour démarrage rapide

---

### 2.8 🟡 TESTS E2E LIMITÉS

**Actuels** (frontend/e2e/):
- `app.e2e.spec.js` → Login, navigate to pages
- `errors.e2e.spec.js` → Error cases

**Manquent**:
- ❌ Créer produit, vérifier affichage
- ❌ Modifier produit, valider sync
- ❌ Mode offline: créer, loss de connexion, reconnect + sync
- ❌ Conflits: créer offline + serveur change, résoudre
- ❌ Permissions: AGENT essaie d'accéder admin → blocked
- ❌ Validations: soumettre formulaire invalide → erreur lisible

**Backend**:
- Tests d'intégration présents
- Mais pas mocked `docker compose` → BD requise pour tests

**Recommandation**:
- ✅ Étendre E2E: scénarios critiques
- ✅ Monter BD test en Docker pour CI/CD
- ✅ Ajouter tests de performances (bundle size, query time)

---

## 3. 🔍 Scan Détaillé de Qualité Code

### 3.1 Backend

| Critère | Verdict | Notes |
|---------|---------|-------|
| **Cohérence code** | ✅ Bon | Routes/service/repository pattern constant |
| **Gestion erreurs** | ✅ Bon | AppError centralisé, codes HTTP corrects |
| **Transactions DB** | ✅ Bon | `.transaction()` utilisé partout |
| **Typage** | 🟡 Partial | Pas de TypeScript, Zod pour validation |
| **Logging** | ⚠️ Basic | Fastify logger par défaut, pas de rotation |
| **Sécurité** | 🟡 Good | JWT OK, bcrypt OK, mais pas de rate-limit |
| **Performance** | 🟡 TBD | Pas testé avec DB réelle, indexes présents |

**Observations**:
- Code lisible, structure cohérente
- Pas de duplication majeure
- Variables d'env bien gérées
- Manque TypeScript (optionnel mais recommandé)
- Manque rate-limiter sur endpoints publics

### 3.2 Frontend

| Critère | Verdict | Notes |
|---------|---------|-------|
| **Cohérence code** | ✅ Bon | Pages/services/store pattern respecté |
| **State management** | ✅ Bon | Zustand pour auth, React Query pour data |
| **Offline readiness** | ✅ Bon | sql.js, sync queue implémentés |
| **Accessibility** | 🟡 Basic | Tailwind pour layout, mais pas d'aria labels |
| **Performance** | 🟡 TBD | Build en production, bundle non mesuré |
| **Testing** | 🟡 Basic | E2E élémentaires, pas de unit tests |
| **CSS** | ✅ Bon | Tailwind bien utilisé, responsive |

**Observations**:
- Bien structuré, composants réutilisables
- Offline sync intégré intelligemment
- Faut tester bundle size (Vite preview)
- E2E à enrichir

### 3.3 Configuration

| Item | Status | Notes |
|------|--------|-------|
| Knex migrations | ✅ OK | Mais V5 fragile (pas d'idempotence) |
| Docker compose | ✅ OK | Fonctionne, health check présent |
| .env | ✅ OK | Exemple présent, secrets non en repo |
| Seed data | ✅ OK | Org + user + supplier + product |
| NPM scripts | ✅ OK | Couverture bonne |

---

## 4. 📊 Résumé Problèmes par Sévérité

### 🔴 Critique (Blocker)

1. **Single-tenant vs Multi-tenant incohérent**
   - Cause confusion majeure
   - Décision à prendre MAINTENANT avant V1 live
   - **Action**: Review DECISIONS.md, clarifier, adapter code/migrations

### 🟠 Haute (Important)

2. **Modules orphelins encombrent** (warehouse-transfers, stock-disposal, stocks, etc.)
   - Techniquement non-blocking mais mauvaise signal
   - **Action**: Nettoyer ou documenter Phase 2

3. **Migrations V5 pas idempotentes**
   - Risque en production si rejeu
   - **Action**: Refactoriser avec vérifications

4. **Frontend CRUD incomplets**
   - Éditition/suppression pas pleinement testés
   - **Action**: Valider E2E ou désactiver en UI

5. **Stratégie sync trop basique**
   - Conflits flou pour l'user
   - **Action**: Ajouter merge strategy fine ou documenter limitations

### 🟡 Moyenne (Should Fix)

6. **Validation éclatée** (backend + frontend, pas de schéma partagé)
   - **Action**: Créer package `@sigasp/schemas` ou mirror Zod

7. **Tests E2E basiques**
   - **Action**: Enrichir scénarios critiques

8. **Logging limité**
   - **Action**: Ajouter winston/pino + rotation

9. **Documentation partielle**
   - **Action**: Remplir TODOs doc

10. **Rate-limiting absent**
    - **Action**: Ajouter `@fastify/rate-limit`

---

## 5. 📋 Checklist de Résolution

### Avant V1 Live (Must-Do)

- [x] **Clarifier single-tenant vs multi-tenant** → Update DECISIONS.md (DÉCIDÉ: multi-tenant)
- [ ] **Nettoyer migrations** (V1-clean ou réviser V5 idempotence)
- [ ] **Valider PostgreSQL local** → `npm run db:init` + tests intégration
- [ ] **Tests E2E étendu** → Login + CRUD + Offline scenarios
- [ ] **Valider offline sync** → Créer, mode avion, sync, vérifier
- [ ] **Frontend CRUD** → Tester édition/suppression complètement

### Post-V1 (Nice-To-Have)

- [ ] Refactoriser migrations (versioning, idempotence robuste)
- [ ] Ajouter TypeScript
- [ ] Rate-limiting
- [ ] Logging centralisé
- [ ] Schémas partagés frontend/backend
- [ ] Merge strategy sync fine
- [ ] Monitoring/alerting
- [ ] Nettoyer modules orphelins (Phase 2)

---

## 6. 🎯 Verdict Final

### État Général
- **Code**: ✅ Bien structuré, patterns cohérents
- **Métier**: ✅ Core functionality prêt (auth, CRUD, stock, achats, paiements)
- **Offline**: ✅ Fondations bonnes, stratégie à affiner
- **Tests**: 🟡 Présents mais légers
- **Documentation**: 🟡 Bonne base, à compléter

### Risques Majeurs
1. 🔴 Single-tenant vs multi-tenant (DOIT être résolu)
2. 🟠 Migrations fragiles en production
3. 🟠 E2E coverage faible (offline, conflits)
4. 🟡 Sync strategy simpliste

### Recommandation Globale
- **Statut actuel**: 🟠 JAUNE
- **Prêt pour pilot interne**: OUI (avec tests)
- **Prêt pour prod**: NON (clarifier architecture, renforcer tests, migration prod-ready)
- **Timeline V1 stable**: 2-3 semaines (si décisions prises vite)

### Prochaines Actions (Priorité)
1. **Urgent (24h)**: Clarifier single/multi-tenant → adapter code
2. **Urgent (48h)**: Valider BD locale, tests d'intégration
3. **Important (1 week)**: Étendre E2E, nettoyer migrations
4. **Important (1 week)**: Documenter, préparer playbook déploiement

---

## Annexe: Commandes de Validation

```bash
# Vérifier compilations
npm run quality                          # Backend + frontend build
npm run test                             # Tests unitaires
npm run test:integration                 # Tests d'intégration API

# Vérifier DB
npm run db:init                          # Init PostgreSQL (nécessite docker/local PG)

# Vérifier offline
npm run frontend:dev                     # Lancer frontend dev
# Tests offline: devtools → logout, mode offline, faire mutations, reconnect

# E2E complets
npm run frontend:e2e:headed              # Tests Playwright en mode visuel
```

---

**Rapport généré**: 22 avril 2026  
**Auditeur**: GitHub Copilot  
**Signature**: SIGASP Audit v2.0
