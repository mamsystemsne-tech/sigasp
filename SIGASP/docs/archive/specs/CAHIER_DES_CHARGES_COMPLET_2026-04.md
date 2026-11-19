<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Cahier des Charges - SIGASP ERP

## Version 2.0.0 - Avril 2026

---

## 1. PRÉSENTATION DU PROJET

### 1.1. Contexte et enjeux

SIGASP est un système ERP (Enterprise Resource Planning) et SAAS modulaire conçu pour la gestion intégrée des processus métier d'une entreprise, ONG, Pharmacie. Le système vise à optimiser la chaîne d'approvisionnement, la gestion des stocks, les achats et les finances à travers une architecture moderne et évolutive.

### 1.2. Vision produit

SIGASP doit devenir **l'ERP de référence** pour les entreprises nécessitant :
- Une simplicité de déploiement et de maintenance
- Une architecture technique lisible et évolutive
- Une couverture fonctionnelle complète des processus métier essentiels
- Un support du travail hors-ligne partiel
- Une interface d'administration web moderne et intuitive

### 1.3. Positionnement marché

ERP modulaire orienté PME/ETI avec focus sur :
- La gestion des stocks et inventaires
- La chaîne d'approvisionnement (achat-réception-paiement-finance)
- La traçabilité et l'audit des opérations
- L'analyse budgétaire et financière
- Le support multi-entrepôts et multi-organisations

---

## 2. OBJECTIFS ET PÉRIMÈTRE

### 2.1. Objectifs généraux

- **Fournir une base backend propre, modulaire et testable**
- **Développer un frontend React cohérent pour l'administration**
- **Assurer une connexion PostgreSQL fiable**
- **Supporter un mode offline-first côté client**
- **Maintenir une architecture simple à faire évoluer**
- **Documenter tous les choix structurants**

### 2.2. Périmètre fonctionnel

#### Modules Core (Phase actuelle - Implémentés)
- ✅ **Authentification & Autorisation** : JWT, RBAC, gestion utilisateurs
- ✅ **Gestion Produits** : Catalogue, références, caractéristiques
- ✅ **Gestion Stock** : Entrées/sorties, calculs dynamiques, inventaires
- ✅ **Gestion Fournisseurs** : CRUD, informations contact, évaluation
- ✅ **Gestion Achats** : Commandes, lignes produits, réceptions partielles
- ✅ **Gestion Paiements** : Enregistrement, liaison commandes, contrôles
- ✅ **Dashboard** : Tableaux de bord analytiques, KPIs, graphiques

#### Modules Avancés (Phase 5.1 - Implémentés)
- ✅ **Gestion Entrepôts** : Multi-dépôts, localisations, organisation
- ✅ **Transferts Internes** : Mouvements inter-services, réservations
- ✅ **Transferts entre Entrepôts** : Workflows expédition/réception
- ✅ **Élimination Stock** : Rebuts, destruction, sorties définitives

#### Modules Business Intelligence (Récemment développés)
- ✅ **Budgets** : Gestion budgétaire, suivi des dépenses, alertes
- ✅ **Rapports** : Génération de rapports, exports, analyses
- ✅ **Journaux d'Audit** : Traçabilité complète, filtres, historique

#### Modules Planifiés (Phase 5.2-5.4)
- ⏳ **Demandes d'Achat** : Processus de validation, workflows
- ⏳ **Analyse des Offres** : Comparaison fournisseurs, scoring
- ⏳ **Gestion Documentaire** : Upload, indexation, recherche
- ⏳ **Alertes Intelligentes** : Règles métier, notifications

### 2.3. Contraintes techniques

- **Architecture** : Monolithe modulaire (pas de microservices)
- **Évolutivité** : Changements incrémentaux privilégiés
- **Documentation** : Synchronisée avec le code en permanence
- **Multi-tenant** : Isolation par organisation (V1 différée)

---

## 3. ARCHITECTURE TECHNIQUE

### 3.1. Architecture générale

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │     Backend     │    │   Base de       │
│   React/Vite    │◄──►│   Fastify/Node  │◄──►│   Données       │
│                 │    │                 │    │   PostgreSQL    │
│ - Pages métier  │    │ - API REST      │    │                 │
│ - Composants UI │    │ - Modules       │    │ - Migrations    │
│ - État global   │    │ - Services      │    │ - Seeds         │
│ - Offline sync  │    │ - RBAC          │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 3.2. Technologies backend

| Composant | Technologie | Version | Justification |
|-----------|-------------|---------|---------------|
| Runtime | Node.js | 18+ | Performance, écosystème riche |
| Framework | Fastify | 5.x | Haute performance, plugins modulaires |
| Base de données | PostgreSQL | 13+ | ACID, JSONB, performances |
| ORM/Query Builder | Knex.js | 3.x | Migrations, multi-dialectes |
| Authentification | JWT | 9.x | Stateless, sécurisé |
| Hashing | bcryptjs | 3.x | Sécurisé, standard |
| Validation | Zod | 3.x | TypeScript-first, performant |
| Tests | Vitest | 2.x | Rapide, intégré Vite |

### 3.3. Technologies frontend

| Composant | Technologie | Version | Justification |
|-----------|-------------|---------|---------------|
| Framework | React | 19.x | Composants, écosystème |
| Build Tool | Vite | 5.x | Rapide, moderne |
| Routing | React Router | 7.x | Navigation déclarative |
| État | Zustand | 4.x | Simple, léger |
| Requêtes | React Query | 5.x | Cache intelligent, mutations |
| UI Framework | Tailwind CSS | 3.x | Utilitaire, performant |
| Tests E2E | Playwright | 1.x | Multi-navigateurs, fiable |

### 3.4. Architecture applicative

#### Structure backend
```
src/
├── app.js                 # Point d'entrée serveur
├── server.js              # Configuration Fastify
├── common/                # Utilitaires partagés
│   ├── auth.js           # Logique JWT/RBAC
│   ├── database.js       # Connexion base
│   ├── errors.js         # Gestion erreurs
│   ├── rbac.js           # Permissions
│   ├── schemas.js        # Validations Zod
│   └── validation.js     # Sanitisation
├── config/               # Configuration
│   └── env.js           # Variables environnement
├── modules/              # Modules métier
│   ├── auth/            # Authentification
│   ├── products/        # Produits
│   ├── stock/           # Stock
│   ├── suppliers/       # Fournisseurs
│   ├── purchases/       # Achats
│   ├── payments/        # Paiements
│   ├── warehouses/      # Entrepôts
│   ├── budgets/         # Budgets
│   ├── reports/         # Rapports
│   └── audit-logs/      # Audit
└── plugins/             # Plugins Fastify
    ├── auth.js          # Authentification
    └── db.js            # Base de données
```

#### Structure frontend
```
frontend/
├── src/
│   ├── main.jsx         # Point d'entrée
│   ├── App.jsx          # Routing principal
│   ├── components/      # Composants réutilisables
│   │   ├── AppShell.jsx # Navigation
│   │   ├── DataTable.jsx# Tables de données
│   │   ├── FormCard.jsx # Formulaires
│   │   └── ...
│   ├── pages/           # Pages métier
│   │   ├── DashboardPage.jsx
│   │   ├── ProductsPage.jsx
│   │   ├── BudgetsPage.jsx
│   │   └── ...
│   ├── services/        # Couche API
│   │   ├── api.js       # Client HTTP
│   │   ├── rbac.js      # Permissions
│   │   └── syncService.js # Sync offline
│   ├── store/           # État global
│   │   ├── authStore.js # Authentification
│   │   └── notificationStore.js
│   └── offline/         # Support offline
│       └── sqliteClient.js
├── public/              # Assets statiques
└── tests/               # Tests E2E
```

### 3.5. Architecture base de données

#### Schéma principal (PostgreSQL)
```sql
-- Organisations (Multi-tenant)
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Utilisateurs
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('ADMIN', 'MANAGER', 'AGENT')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Produits
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  sku VARCHAR(100) UNIQUE,
  unit_price DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Entrepôts
CREATE TABLE warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id),
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  address TEXT,
  is_active BOOLEAN DEFAULT true
);

-- Budgets
CREATE TABLE budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id),
  project_id UUID REFERENCES projects(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  total_amount DECIMAL(12,2) NOT NULL,
  spent_amount DECIMAL(12,2) DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status VARCHAR(20) DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Journaux d'audit
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id),
  user_id UUID REFERENCES users(id),
  action VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 4. EXIGENCES FONCTIONNELLES

### 4.1. Gestion des utilisateurs et sécurité

#### Authentification
- **Connexion** : Email/mot de passe avec JWT
- **Inscription** : Création de compte avec validation
- **Profil** : Consultation et mise à jour du profil utilisateur
- **Déconnexion** : Invalidation du token

#### Autorisation (RBAC)
- **Rôles système** :
  - `ADMIN` : Accès complet à toutes les fonctionnalités
  - `MANAGER` : Gestion opérationnelle, budgets, rapports
  - `AGENT` : Opérations quotidiennes (lecture + création)
- **Permissions granulaires** : Par module et action (read/create/update/delete)

### 4.2. Gestion des produits

- **CRUD complet** : Création, lecture, modification, suppression
- **Informations** : Nom, description, SKU, prix unitaire
- **Stock dynamique** : Calcul automatique du stock disponible
- **Recherche** : Filtrage par nom, SKU, catégorie

### 4.3. Gestion des stocks

- **Entrées de stock** : Enregistrement des réceptions
- **Sorties de stock** : Contrôle des quantités disponibles
- **Calculs dynamiques** : Stock disponible en temps réel
- **Résumé par produit** : Vue d'ensemble des mouvements
- **Blocage automatique** : Prévention des sorties > stock disponible

### 4.4. Gestion des achats

- **Commandes d'achat** : Création avec lignes de produits
- **Workflow** : Brouillon → Confirmé → Reçu → Payé
- **Réceptions partielles** : Possibilité de recevoir partiellement
- **Suivi** : Quantités commandées vs reçues vs payées

### 4.5. Gestion des paiements

- **Enregistrement** : Paiements liés aux commandes
- **Contrôles** : Montant ≤ montant commande restant
- **Traçabilité** : Historique des paiements par commande
- **Statuts** : En attente, Partiel, Complet

### 4.6. Gestion budgétaire

- **Création de budgets** : Par projet ou département
- **Suivi des dépenses** : Calcul automatique du % dépensé
- **Visualisation** : Barres de progression colorées
- **Alertes** : Notifications de dépassement
- **Statuts** : Actif, Terminé, Annulé, Dépassé

### 4.7. Rapports et analyses

- **Types de rapports** :
  - Ventes et revenus
  - Achats et dépenses
  - État des stocks
  - Performance fournisseurs
  - Analyse budgétaire
- **Filtres** : Dates, projets, entrepôts, fournisseurs
- **Exports** : PDF, Excel, CSV
- **Programmation** : Rapports périodiques

### 4.8. Journaux d'audit

- **Traçabilité complète** : Toutes les actions utilisateur
- **Filtrage avancé** : Par utilisateur, action, entité, période
- **Visualisation** : Badges colorés par type d'action
- **Recherche** : Texte libre dans les détails
- **Statistiques** : Comptes par type d'action

### 4.9. Synchronisation offline

- **File locale** : SQLite via sql.js côté frontend
- **Queue de synchronisation** : Stockage des opérations hors-ligne
- **Batch processing** : Application groupée des changements
- **Idempotence** : Gestion des doublons et conflits
- **Stratégie** : Last-write-wins pour les conflits simples

---

## 5. EXIGENCES TECHNIQUES

### 5.1. Performance

- **Temps de réponse API** : < 200ms pour les requêtes standard
- **Temps de chargement frontend** : < 3 secondes initial
- **Calculs temps réel** : Stock et budgets mis à jour instantanément
- **Gestion de charge** : Support de 100+ utilisateurs simultanés

### 5.2. Sécurité

- **Authentification** : JWT avec expiration (8h)
- **Autorisation** : Vérification RBAC à chaque endpoint
- **Validation** : Entrées sanitizées avec Zod
- **Chiffrement** : Mots de passe hashés avec bcrypt
- **Audit** : Traçabilité de toutes les actions sensibles

### 5.3. Disponibilité

- **Uptime cible** : 99.5% en production
- **Maintenance** : Fenêtres planifiées, migrations zero-downtime
- **Backup** : Sauvegarde automatique base de données
- **Récupération** : Procédures de restauration documentées

### 5.4. Évolutivité

- **Architecture modulaire** : Ajout de modules sans refactoring
- **Base de données** : Schéma évolutif avec migrations
- **API** : Versionnée, backward-compatible
- **Frontend** : Composants réutilisables

### 5.5. Maintenabilité

- **Code coverage** : Tests unitaires > 80%
- **Documentation** : API documentée avec OpenAPI
- **Logs** : Centralisés et structurés
- **Monitoring** : Métriques clés exposées

---

## 6. CONTRAINTES ET RÈGLES MÉTIER

### 6.1. Règles de gestion

#### Stocks
- **Quantités positives** : Interdiction des stocks négatifs
- **Traçabilité** : Chaque mouvement tracé avec référence
- **Cohérence** : Stock calculé = entrées - sorties

#### Achats
- **Workflow strict** : Commande → Réception → Paiement
- **Contrôles** : Réception ≤ commande, paiement ≤ réception
- **Historique** : Traçabilité complète du processus

#### Budgets
- **Engagement** : Dépenses contrôlées par rapport au budget
- **Alertes** : Notification à 80% et 100% du budget
- **Clôture** : Budgets clôturés automatiquement à échéance

### 6.2. Contraintes d'intégrité

- **Clés étrangères** : Contraintes référentielles actives
- **Unicité** : SKU produits, codes entrepôts, emails utilisateurs
- **Énumérations** : Statuts contrôlés par CHECK constraints
- **Triggers** : Calculs automatiques (stocks, budgets)

### 6.3. Règles de sécurité

- **Principe du moindre privilège** : Permissions minimales par défaut
- **Séparation des rôles** : ADMIN ≠ MANAGER ≠ AGENT
- **Audit obligatoire** : Toutes les modifications tracées
- **Expiration** : Tokens et sessions avec timeout

---

## 7. PLANIFICATION ET PHASES

### 7.1. Phase actuelle (V2.0.0 - Complète)
- ✅ Architecture de base et modules core
- ✅ Frontend d'administration complet
- ✅ Modules avancés (entrepôts, transferts)
- ✅ Modules BI (budgets, rapports, audit)

### 7.2. Phase 5.2 - Chaîne d'achats avancée (Q2 2026)
- Demandes d'achat avec workflow d'approbation
- Analyse comparative des offres fournisseurs
- Gestion documentaire intégrée
- Réceptions avec contrôle qualité

### 7.3. Phase 5.3 - Finances (Q3 2026)
- Demandes de paiement avancées
- Intégration comptable
- Gestion des termes de paiement
- Rapports financiers détaillés

### 7.4. Phase 5.4 - Intelligence artificielle (Q4 2026)
- Alertes intelligentes basées sur règles
- Prédictions de stock et demandes
- Optimisation automatique des achats
- Analytics prédictifs

---

## 8. CRITÈRES D'ACCEPTATION

### 8.1. Critères techniques
- [ ] Build backend sans erreur
- [ ] Build frontend sans erreur
- [ ] Tests unitaires > 80% coverage
- [ ] Tests E2E passent sur les scénarios critiques
- [ ] Démarrage en < 30 secondes
- [ ] Performance API < 200ms

### 8.2. Critères fonctionnels
- [ ] CRUD complet sur tous les modules
- [ ] Workflows métier respectés
- [ ] Contrôles d'intégrité actifs
- [ ] Interface responsive et intuitive
- [ ] Exports fonctionnels (PDF/Excel/CSV)

### 8.3. Critères qualité
- [ ] Code review validé
- [ ] Documentation à jour
- [ ] Sécurité auditée
- [ ] Performance validée en charge

---

## 9. RISQUES ET MITIGATION

### 9.1. Risques identifiés

| Risque | Probabilité | Impact | Mitigation |
|--------|-------------|--------|------------|
| Complexité architecture | Moyenne | Élevé | Revue architecturale régulière |
| Performance base de données | Élevée | Moyen | Optimisations et indexation |
| Sécurité des données | Élevée | Élevé | Audit sécurité trimestriel |
| Adoption utilisateur | Moyenne | Moyen | Formation et documentation |
| Évolutivité | Faible | Élevé | Architecture modulaire |

### 9.2. Plan de continuité
- **Sauvegarde** : Base de données quotidiènne
- **Récupération** : Procédures documentées < 4h
- **Monitoring** : Alertes automatiques sur métriques clés
- **Support** : Équipe disponible 24/7 pour production

---

## 10. CONCLUSION

SIGASP version 2.0.0 représente une **base solide et évolutive** pour un ERP d'entreprise moderne. L'architecture modulaire, les technologies choisies et la couverture fonctionnelle actuelle permettent une montée en puissance progressive vers un système complet de gestion d'entreprise.

Les développements récents (budgets, rapports, audit) démontrent la **maturité technique** du projet et sa capacité à intégrer de nouveaux modules métier de manière cohérente.

**Prochaine étape** : Stabilisation runtime complète et déploiement en production pour validation des flux de bout en bout.