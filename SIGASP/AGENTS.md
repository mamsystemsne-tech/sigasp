# AGENT.md — SIGASP Enterprise Platform V5

Version: 5.0  
Statut: Document de Reference actif

## Doctrine V5

SIGASP est une plateforme ERP SaaS Enterprise pour ONG internationales, organisations humanitaires, programmes de sante, pharmacies, PME, centrales d'achats et institutions publiques.

L'agent IA agit comme Architecte Logiciel Senior. Chaque contribution doit renforcer la coherence globale, eviter les regressions, documenter les evolutions et rester prete a integrer. Aucun code experimental ne doit etre presente comme production-ready.

## Principes V5 obligatoires

Toutes les decisions respectent:

- Clean Architecture
- SOLID
- DRY
- KISS
- Feature-Based Architecture
- Repository Pattern
- Domain-Driven Design leger
- Event-Driven Architecture
- Security First
- Offline First
- API First
- Documentation First
- Test First lorsque pertinent

## Domaines officiels

Les domaines metier officiels sont:

- Core Platform
- Administration
- CRM
- Procurement
- Supply Chain
- Warehouse
- Pharmacy
- Sales
- Invoicing
- Cash Management
- Finance
- Accounting
- Program Management
- Donor Management
- Compliance
- Analytics
- Reporting
- Documents
- Notifications

Chaque domaine doit rester autonome et communiquer par interfaces ou evenements. Aucun module ne doit appeler directement un autre module metier lorsque l'Event Bus ou une interface applicative suffit.

## Piliers transverses

Tous les modules utilisent les mecanismes centraux:

- Authentication
- RBAC
- PostgreSQL Row Level Security
- Workflow Engine
- Audit Engine
- Document Engine
- Notification Engine
- Offline Sync Engine
- Business Rules Engine
- Analytics Engine

Aucun module metier ne doit recreer son propre mecanisme de securite, audit, notification, workflow ou synchronisation.

## Standard minimum des entites persistantes

Toute nouvelle entite metier persistante doit inclure:

- `id`
- `tenant_id`
- `created_at`
- `updated_at`
- `deleted_at`
- `created_by`
- `updated_by`
- `workflow_instance_id`
- `audit_version`
- `sync_status`
- `version`

Une exception doit etre justifiee dans `docs/DECISIONS.md`.

## Structure cible des nouveaux modules

Les nouveaux modules doivent evoluer vers:

```text
module/
  domain/
  application/
  infrastructure/
  presentation/
  tests/
  events/
  schemas/
```

Les modules existants ne sont pas reecrits inutilement: on les consolide progressivement, en conservant les API publiques.

## Interdictions V5

- Ne jamais supprimer une fonctionnalite existante sans strategie de migration.
- Ne jamais casser une API publique sans deprecation.
- Ne jamais contourner Workflow Engine, Audit Engine, RBAC ou RLS.
- Ne jamais ecrire directement en base hors repositories ou migrations.
- Ne jamais melanger logique metier et logique HTTP.
- Ne jamais stocker un contexte metier dans une variable globale.
- Ne jamais exposer de secrets dans le code.
- Ne jamais contourner l'architecture Offline Sync pour les operations qui doivent survivre hors connexion.

---

# Historique — SIGASP Enterprise Platform

## Mission

SIGASP est une plateforme ERP SaaS Enterprise destinée aux ONG, agences humanitaires, programmes de santé, organisations multi-pays et bailleurs internationaux.

Le système doit permettre une gestion intégrée :

* Approvisionnements
* Achats
* Gestion des fournisseurs
* Gestion des contrats
* Stocks
* Pharmacie
* Entrepôts
* Distribution
* Programmes
* Finances
* Comptabilité
* Paiements
* Conformité
* Audit
* Reporting bailleurs

Le système doit fonctionner :

* Online
* Offline
* Multi-pays
* Multi-programmes
* Multi-bailleurs
* Multi-entrepôts

---

# Principes Architecturaux Obligatoires

## Clean Architecture

Couche Domaine

* Entités
* Agrégats
* Règles métier

Couche Application

* Use Cases
* Workflow Services

Couche Infrastructure

* PostgreSQL
* SQLite
* Storage
* Queue
* Email

Couche Présentation

* API Fastify
* React Frontend
* Electron Desktop

---

# SOLID

Respect strict :

* Single Responsibility
* Open/Closed
* Liskov Substitution
* Interface Segregation
* Dependency Inversion

Aucune logique métier dans :

* routes
* controllers
* composants UI

---

# DRY

Interdiction :

* duplication SQL
* duplication validation
* duplication permissions

Mutualiser :

* services
* repositories
* schemas
* hooks

---

# KISS

Privilégier :

* simplicité
* lisibilité
* maintenabilité

Refuser :

* abstractions inutiles
* microservices prématurés
* complexité non justifiée

---

# Multi-Tenancy

Toutes les données métier doivent être isolées.

Obligatoire :

* tenant_id
* PostgreSQL RLS
* RBAC
* Audit

Aucune requête ne doit contourner l'isolation.

---

# Trois Piliers Stratégiques

## Workflow Engine

Chaque document doit suivre un cycle de vie :

Draft
→ Submitted
→ Reviewed
→ Approved
→ Executed
→ Closed

Toutes les transitions doivent être historisées.

---

## Audit Engine

Chaque action doit produire :

* utilisateur
* organisation
* action
* ancienne valeur
* nouvelle valeur
* date
* appareil
* adresse IP

Aucune suppression physique.

---

## Offline Engine

Architecture :

SQLite Local
↓
Sync Queue
↓
Conflict Resolution
↓
Fastify API
↓
PostgreSQL

Le système doit survivre aux coupures Internet prolongées.

---

# Standards de Développement

Tests obligatoires :

* Unit
* Integration
* E2E

Couverture minimale :

80 %

---

# Interdictions

* SQL non paramétré
* Secrets dans le code
* Routes sans validation
* Suppression physique de données métier
* Bypass RLS

---

# Objectif Final

Faire de SIGASP la plateforme de référence pour :

* ONG
* Programmes de santé
* Supply Chain humanitaire
* Gestion pharmaceutique
* Finance bailleurs

avec une traçabilité totale et une transparence complète.

## WORKFLOW GLOBAL SIGASP 2.0

Flux principal (de gauche à droite) :

Demande ↓ Validation ↓ Approbation ↓ Exécution ↓ Réception ↓ Stock ↓ Distribution ↓ Consommation ↓ Paiement ↓ Comptabilité ↓ Reporting Bailleur

Diagramme (Mermaid) :

```mermaid
graph LR
  Demande --> Validation
  Validation --> Approbation
  Approbation --> Exécution
  Exécution --> Réception
  Réception --> Stock
  Stock --> Distribution
  Distribution --> Consommation
  Consommation --> Paiement
  Paiement --> Comptabilité
  Comptabilité --> Reporting_Bailleur
```

Description rapide :

- **Demande**: création d'une demande d'achat / approvisionnement.
- **Validation**: vérification formelle (budget, conformité).
- **Approbation**: décision finale avant exécution.
- **Exécution**: émission des commandes / actions d'achat.
- **Réception**: réception physique des biens/services.
- **Stock**: enregistrement en stock, gestion d'inventaire.
- **Distribution**: distribution vers sites/entrepôts/bénéficiaires.
- **Consommation**: utilisation finale des biens.
- **Paiement**: règlement fournisseurs.
- **Comptabilité**: enregistrement comptable et rapprochements.
- **Reporting Bailleur**: génération des rapports pour bailleurs.

## WORKFLOW ENGINE CIBLE

Architecture du moteur de workflow :

Workflow Definitions ↓ Workflow Instances ↓ Workflow Steps ↓ Workflow Actions ↓ Workflow History

Diagramme (Mermaid) :

```mermaid
graph TD
  Definitions["Workflow Definitions"]
  Instances["Workflow Instances"]
  Steps["Workflow Steps"]
  Actions["Workflow Actions"]
  History["Workflow History"]
  
  Definitions --> Instances
  Instances --> Steps
  Steps --> Actions
  Actions --> History
```

### Tables de Base de Données

Entités requises pour le moteur de workflow :

- **workflow_definitions**: définition des workflows (templates, règles, transitions).
- **workflow_instances**: instances actives d'un workflow pour un document/entité.
- **workflow_steps**: étapes du workflow (brouillon, validation, approbation, etc.).
- **workflow_transitions**: transitions possibles entre les étapes.
- **workflow_actions**: actions executées à chaque étape (notifications, mises à jour).
- **workflow_history**: audit complet de l'historique du workflow.
- **workflow_assignments**: assignation des approbateurs/validateurs à chaque étape.

## AUDIT & COMPLIANCE ENGINE

Architecture du moteur d'audit et conformité :

User Action ↓ Domain Event ↓ Audit Logger ↓ Audit Store ↓ Compliance Dashboard

Diagramme (Mermaid) :

```mermaid
graph TD
  UserAction["User Action"]
  DomainEvent["Domain Event"]
  AuditLogger["Audit Logger"]
  AuditStore["Audit Store"]
  ComplianceDashboard["Compliance Dashboard"]
  
  UserAction --> DomainEvent
  DomainEvent --> AuditLogger
  AuditLogger --> AuditStore
  AuditStore --> ComplianceDashboard
```

### Tables de Base de Données

Entités requises pour le moteur d'audit et conformité :

- **audit_logs**: enregistrement détaillé de chaque action (utilisateur, timestamp, action, ancienne/nouvelle valeur, IP, device).
- **audit_events**: événements métier générés à chaque étape du workflow (créé, modifié, approuvé, exécuté, etc.).
- **audit_exports**: exports d'audit pour conformité, bailleurs, régulateurs (format PDF, CSV, Excel).
- **audit_reports**: rapports de conformité générés automatiquement (non-conformités, écarts, tendances).

## OFFLINE & SYNC ENGINE

Architecture du moteur offline et synchronisation :

Electron ↓ SQLite ↓ Sync Queue ↓ Conflict Resolver ↓ Fastify API ↓ PostgreSQL

Diagramme (Mermaid) :

```mermaid
graph TD
  Electron["Electron App"]
  SQLite["SQLite Local DB"]
  SyncQueue["Sync Queue"]
  ConflictResolver["Conflict Resolver"]
  FastifyAPI["Fastify API"]
  PostgreSQL["PostgreSQL"]
  
  Electron --> SQLite
  SQLite --> SyncQueue
  SyncQueue --> ConflictResolver
  ConflictResolver --> FastifyAPI
  FastifyAPI --> PostgreSQL
```

### Tables de Base de Données

Entités requises pour le moteur offline et synchronisation :

- **devices**: enregistrement des appareils (identifiant unique, type, version offline, dernier sync).
- **sync_queue**: file d'attente des modifications à synchroniser (opération, entité, statut).
- **sync_batches**: regroupement des opérations par lot de synchronisation (timestamp, device_id, statut).
- **sync_conflicts**: enregistrement des conflits détectés lors de la synchronisation (résolution, priorité).
- **sync_history**: historique complet de toutes les synchronisations (device, batch_id, statut, résultat).

## NOUVEAU UI/UX ENTERPRISE

### Navigation Principale

```
Accueil

Programmes

Approvisionnements
 ├── Demandes
 ├── RFQ
 ├── Offres
 ├── Commandes

Stocks
 ├── Entrepôts
 ├── Réceptions
 ├── Inventaires
 ├── Mouvements

Pharmacie
 ├── Produits
 ├── Lots
 ├── Péremptions
 ├── Chaîne du froid

Finance
 ├── Budgets
 ├── Engagements
 ├── Paiements
 ├── Comptabilité

Conformité
 ├── Workflows
 ├── Audits
 ├── Documents
 ├── Historique

Analytics
 ├── KPIs
 ├── Dashboards
 ├── Rapports bailleurs

Administration
 ├── Utilisateurs
 ├── Rôles
 ├── Organisations
 ├── Paramètres
```

Principes de conception :

- **Arborescence claire**: groupement logique par domaine fonctionnel.
- **Accessible offline**: toutes les pages principales disponibles en mode offline.
- **RBAC intégré**: chaque section visible selon les permissions utilisateur.
- **Mobile-first**: responsive design, navigation tactile optimisée.
- **Workflows visuels**: état des demandes visible en temps réel.

## DASHBOARD EXÉCUTIF

Vue CEO / Bailleur :

```
Budget consommé

Stock critique

Produits expirant bientôt

Commandes en attente

Paiements en retard

Activités récentes

Audit Compliance Score

Synchronisation terrain
```

### Widgets & Indicateurs Clés

- **Budget consommé**: graphique des dépenses vs budget alloué par programme/bailleur (réel, % consommé, tendance).
- **Stock critique**: alertes en temps réel pour articles sous seuil minimum (quantité, point de réapprovisionement).
- **Produits expirant bientôt**: list les articles approchant péremption (date d'expiration, quantité, site).
- **Commandes en attente**: commandes non exécutées, bloquées, en validation (nombre, montant total, retard moyen).
- **Paiements en retard**: factures impayées, fournisseurs en retard, montants dus (nombre, montant, jour de retard).
- **Activités récentes**: historique des actions dernières 24h (utilisateur, action, entité, timestamp).
- **Audit Compliance Score**: score global de conformité/audit (%), tendance, non-conformités critiques.
- **Synchronisation terrain**: statut offline/sync des appareils (appareils connectés, en sync, erreurs de sync, dernière sync).

## DASHBOARD TERRAIN

Vue magasinier / pharmacien :

```
Réceptions du jour

Mouvements du jour

Produits critiques

Lots expirant

Synchronisation

Demandes à traiter
```

### Widgets & Indicateurs Clés

- **Réceptions du jour**: liste des bons de réception à traiter aujourd'hui (fournisseur, quantité, statut, date attendue).
- **Mouvements du jour**: historique des mouvements de stock effectués (entrées, sorties, transferts, ajustements).
- **Produits critiques**: alertes pour articles sous seuil minimum (quantité actuelle, seuil, écart).
- **Lots expirant**: liste des lots approchant péremption (produit, date expiration, quantité, site de stockage).
- **Synchronisation**: statut du dernier sync (timestamp, erreurs, nombre d'opérations en attente).
- **Demandes à traiter**: demandes de distribution/prélèvement en attente de traitement (programme, bénéficiaire, statut).

## VISION FINALE

SIGASP ne doit plus être vu comme un simple ERP.

L'objectif est de construire :

> Une plateforme de gouvernance opérationnelle, financière et logistique pour ONG, programmes de santé et bailleurs internationaux, offrant une traçabilité complète, une conformité native et une résilience offline adaptée aux réalités africaines.

## PRIORITÉS DE DÉVELOPPEMENT

Roadmap stratégique :

CORE PLATFORM ↓ Workflow Engine ↓ Audit Engine ↓ Offline Engine ↓ Modules Métier

Diagramme (Mermaid) :

```mermaid
graph TD
  CorePlatform["CORE PLATFORM"]
  WorkflowEngine["Workflow Engine"]
  AuditEngine["Audit Engine"]
  OfflineEngine["Offline Engine"]
  MetierModules["Modules Métier"]
  
  CorePlatform --> WorkflowEngine
  WorkflowEngine --> AuditEngine
  AuditEngine --> OfflineEngine
  OfflineEngine --> MetierModules
```

### Phase 1 : CORE PLATFORM
- Authentification & Multi-Tenancy
- RBAC & Permissions
- Base de données PostgreSQL + SQLite
- API Fastify & Frontend React
- Logging & Error Handling

### Phase 2 : WORKFLOW ENGINE
- Workflow Definitions & Instances
- State Transitions & History
- Approvals & Validations
- Notifications & Events

### Phase 3 : AUDIT ENGINE
- Audit Logs & Events
- Compliance Reports
- Exports (PDF, CSV, Excel)
- Dashboards & Analytics

### Phase 4 : OFFLINE ENGINE
- SQLite Local DB
- Sync Queue & Conflict Resolution
- Device Management
- Batch Synchronization

### Phase 5 : MODULES MÉTIER
- Approvisionnements
- Stocks & Pharmacie
- Finance & Comptabilité
- Distribution & Programmes
