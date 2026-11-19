# Guide de Test Manuel - SIGASP

**Version:** 1.0  
**Date:** 21 mai 2026  
**Statut:** Documentation complète des procédures de test manuel

---

## Table des matières

1. [Préparation de l'environnement](#préparation)
2. [Tests unitaires et intégration](#tests-auto)
3. [Tests E2E frontend](#tests-e2e)
4. [Tests de flux complets](#flux-complets)
5. [Tests de sécurité](#sécurité)
6. [Tests offline et synchronisation](#offline)
7. [Rapports et métriques](#rapports)

---

## Préparation de l'environnement {#préparation}

### Prérequis système

```bash
# Node.js 20+
node --version

# npm 10+
npm --version

# PostgreSQL 15+ (production) OU SQLite (développement/tests)
psql --version

# Docker Desktop (optionnel pour tests intégrés)
docker --version
```

### Installation et initialisation

#### 1. Cloner et installer les dépendances

```bash
cd /path/to/SIGASP
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

#### 2. Configuration développement locale

**Backend (`backend/.env`):**
```env
NODE_ENV=development
PORT=3000
HOST=0.0.0.0
DATABASE_URL=postgresql://sigasp_admin:change_me@localhost:5432/sigasp_main
JWT_SECRET=dev_secret_key_256_bits_minimum
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN_DAYS=30
FRONTEND_URL=http://localhost:5174
DB_PASSWORD=change_me
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:3000/api
VITE_APP_NAME=SIGASP DEV
```

#### 3. Initialiser la base de données

```bash
# Créer la base PostgreSQL
createdb sigasp_main
createuser sigasp_admin --password

# Lancer les migrations
cd backend
npm run db:init

# Charger les données de test (seed)
npm run db:seed
```

#### 4. Vérifier l'API

```bash
cd backend
npm run quality:api
# OU
node scripts/verify-api.js
```

Expected output:
```
✓ GET  /health          [200]
✓ GET  /status          [200]
✓ POST /api/auth/login  [200]
```

---

## Tests unitaires et intégration {#tests-auto}

### Exécuter tous les tests backend

```bash
cd backend
npm test
# OU pour mode watch
npm run test:watch
```

**Résultats attendus:**
- Minimum 48 tests backend
- Couverture critères: Auth, RBAC, Multi-tenant, Stock, Payments, Sync
- Durée: ~30-40 secondes

### Tests spécifiques par module

```bash
# Tests d'authentification
npm test -- auth.service.spec.js

# Tests RBAC
npm test -- rbac.spec.js

# Tests de synchronisation offline
npm test -- sync.service.spec.js

# Tests de paiements
npm test -- payments.service.spec.js

# Tests intégration API complète
npm test -- api.modules.integration.spec.js
```

### Vérifier la couverture des tests

```bash
npm run test -- --coverage
# Cible minimale: 80% sur zones critiques (auth, rbac, multi-tenant)
```

---

## Tests E2E frontend {#tests-e2e}

### Prérequis

1. **Backend en cours d'exécution**
   ```bash
   cd backend
   npm start
   # Doit écouter sur http://localhost:3000
   ```

2. **Frontend en preview ou dev**
   ```bash
   cd frontend
   npm run dev
   # OU pour production
   npm run build && npm run preview
   # Doit écouter sur http://localhost:5174
   ```

3. **PostgreSQL accessible** avec données de seed chargées

### Lancer les tests E2E

#### Mode automatisé (headless)

```bash
cd frontend
npm run e2e
```

#### Mode visuel (déboguer les tests)

```bash
cd frontend
# Affiche le navigateur lors de l'exécution
npm run e2e:headed
```

#### Mode UI (Playwright Test UI)

```bash
cd frontend
npm run e2e:ui
# Ouvre une interface graphique pour gérer les tests
```

### Cas de test E2E couverts

| N° | Scenario | Étapes | Critères d'acceptation |
|---|---|---|---|
| 1 | Authentification | Accéder /login → saisir credentials → cliquer "Se connecter" | Redirection vers tableau de bord, session stockée |
| 2 | Navigation modules | Cliquer Produits → Fournisseurs → Stock → Paiements | Tous les modules chargent sans erreur |
| 3 | Création fournisseur | Accéder Fournisseurs → saisir code/nom/email → "Ajouter" | Fournisseur visible dans liste |
| 4 | Création produit | Accéder Produits → saisir SKU/nom/prix → "Ajouter" | Produit visible, prix validé |
| 5 | Mouvement stock | Accéder Stock → créer entrée → créer sortie | Quantités mises à jour correctement |
| 6 | Accès offline | Ouvrir sync panel → activer mode offline → opération | Opération mise en queue locale |
| 7 | Erreurs validation | Soumettre form incomplète/invalide | Messages d'erreur affichés, pas d'appel API |

### Résultat attendu

```
✓ 6 tests passed (tous les tests E2E passent avec PostgreSQL disponible)
  ✓ login and module navigation
  ✓ create supplier, product and stock movement
  ✓ opens offline sync panel
  ✓ shows login error on invalid credentials
  ✓ redirects to login with expired token
  ✓ blocks payment submit on client-side validation
```

---

## Tests de flux complets {#flux-complets}

### Flux 1: Achat complet (fournisseur → produit → commande → paiement)

**Préalable:** Être authentifié en tant qu'admin

**Étapes:**

1. **Créer un fournisseur**
   - Menu → Fournisseurs
   - Code: `SUP-TEST-001`
   - Nom: `Test Supplier`
   - Email: `supplier@test.local`
   - Téléphone: `+22790000000`
   - Adresse: `Niamey`
   - Cliquer "Ajouter le fournisseur"
   - ✓ Vérifier: Fournisseur apparaît dans la liste

2. **Créer un produit**
   - Menu → Produits
   - SKU: `PRD-TEST-001`
   - Nom: `Produit de test`
   - Unité: `piece`
   - Prix unitaire: `1500`
   - Seuil alerte: `1`
   - Cliquer "Ajouter le produit"
   - ✓ Vérifier: Produit apparaît dans la liste

3. **Effectuer une entrée de stock**
   - Menu → Stock
   - Cliquer "Nouvelle entrée"
   - Produit: Sélectionner `PRD-TEST-001`
   - Quantité: `10`
   - Date: Aujourd'hui
   - Cliquer "Enregistrer"
   - ✓ Vérifier: Stock = 10 pour ce produit

4. **Créer une commande d'achat**
   - Menu → Achats
   - Cliquer "Nouvelle commande"
   - Fournisseur: `Test Supplier`
   - Ajouter ligne:
     - Produit: `PRD-TEST-001`
     - Quantité: `5`
     - Prix unitaire: `1500`
   - Date prévue livraison: J+7
   - Cliquer "Créer la commande"
   - ✓ Vérifier: Commande crée avec statut "DRAFT"

5. **Enregistrer un paiement**
   - Menu → Paiements
   - Cliquer "Nouveau paiement"
   - Commande: Sélectionner commande créée
   - Montant: `7500` (5 × 1500)
   - Méthode: `Virement`
   - Date: Aujourd'hui
   - Référence: `REF-001`
   - Cliquer "Enregistrer le paiement"
   - ✓ Vérifier: Paiement enregistré, statut = "COMPLETED"

6. **Valider le tableau de bord**
   - Menu → Tableau de bord
   - ✓ Vérifier: Cartes actualisées (stock, achats, paiements)

---

### Flux 2: Synchronisation offline

**Préalable:** Backend + Frontend en cours d'exécution

**Étapes:**

1. **Préparer une création en mode normal**
   - Accéder à Produits
   - Crée un produit `PRD-OFFLINE-001`
   - Fermer le formulaire (ne pas soumettre)

2. **Désactiver la connexion réseau (DevTools)**
   - F12 → Network → "Offline"

3. **Soumettre le formulaire produit**
   - Remplir: SKU, nom, prix
   - Cliquer "Ajouter"
   - ✓ Vérifier: Message "Opération mise en queue" apparaît

4. **Ouvrir le panel synchronisation**
   - Cliquer icône sync en haut
   - ✓ Vérifier: Queue locale montre 1 opération en attente

5. **Réactiver la connexion réseau**
   - F12 → Network → "Online"

6. **Déclencher la synchronisation**
   - Cliquer "Synchroniser maintenant" dans le panel
   - ✓ Vérifier: Opération s'exécute, produit apparaît dans la liste

---

## Tests de sécurité {#sécurité}

### Test 1: Authentification expire

**Étapes:**

1. Se connecter avec admin@sigasp.local / Admin123!
2. Ouvrir DevTools → Application → Cookies
3. Noter l'expiration du token (`sigasp_access_token`)
4. Attendre l'expiration (ou modifier manuellement)
5. Tenter une action (ex: aller à Produits)
6. ✓ Vérifier: Redirection vers /login avec message session expirée

### Test 2: Accès multi-tenant bloqué

**Prérequis:** Deux utilisateurs avec organisations différentes créés manuellement

**Étapes:**

1. Authentifié en tant que User1 (Org A)
2. Ouvrir DevTools → Network
3. Créer un produit pour Org A
4. Modifier l'ID du produit dans l'URL de la requête API
5. ✓ Vérifier: Erreur 403 (Forbidden) si le produit appartient à Org B

### Test 3: Validation côté client

**Étapes:**

1. Menu → Paiements
2. Cliquer "Nouveau paiement"
3. Laisser "Montant" vide → Cliquer soumettre
4. ✓ Vérifier: Message d'erreur "Montant obligatoire"
5. Saisir montant = `-100`
6. ✓ Vérifier: Message d'erreur "Montant doit être > 0"
7. Saisir montant = `abc`
8. ✓ Vérifier: Message d'erreur "Montant invalide"

### Test 4: Rate limiting

**Étapes:**

1. Accéder au formulaire de login
2. Saisir email = `admin@sigasp.local`
3. Saisir mot de passe = `wrong`
4. Cliquer "Se connecter" → Erreur
5. Répéter 5 fois rapidement
6. ✓ Vérifier: Message "Trop de tentatives, réessayez dans X secondes"

---

## Tests offline et synchronisation {#offline}

### Simulation de perte de connexion

**Contexte:** Certains utilisateurs en Afrique ont des interruptions réseau fréquentes

**Test: Opérations en queue puis sync**

```bash
# Avec DevTools F12 → Network → "Offline"

1. Créer produit → Queue
2. Créer fournisseur → Queue
3. Créer entrée stock → Queue

# Vérifier: 3 opérations en attente dans le panel sync

# Puis "Online" + "Synchroniser maintenant"
# Vérifier: Toutes les opérations s'exécutent dans l'ordre
```

### Résolution de conflits

**Scénario:** Même opération modifiée offline et online

```bash
1. Produit créé = {id: 1, name: "A", prix: 100}
2. Offline: Modifier → {name: "B"}
3. Simultané (serveur): Modification → {name: "C"}
4. Synchroniser
5. ✓ Vérifier: Dialog propose "Garder local" ou "Garder serveur"
6. Choisir "Garder local" → nom final = "B"
```

---

## Rapports et métriques {#rapports}

### Générer un rapport de test complet

```bash
# Backend: couverture + résultats
cd backend
npm test -- --reporter=verbose > test_report.txt
npm test -- --coverage > coverage_report.txt

# Frontend: résultats E2E
cd frontend
npm run e2e > e2e_report.txt 2>&1
```

### Checklist de validation finale

- [ ] Tous les tests backend passent (minimum 48)
- [ ] Couverture backend ≥ 80% sur zones critiques
- [ ] Tests E2E passent (6/6) avec PostgreSQL
- [ ] Flux achat complet validé manuellement
- [ ] Synchronisation offline testée
- [ ] Sécurité authentification validée
- [ ] Multi-tenant isolation confirmée
- [ ] Validation côté client fonctionnelle
- [ ] Rate limiting actif
- [ ] Logs audit générés pour actions sensibles

---

## Dépannage courant

### Les tests E2E échouent avec "Connection refused"

**Cause:** Backend n'est pas en cours d'exécution  
**Solution:**
```bash
cd backend
npm start
# Attendre "Server listening on port 3000"
```

### Les tests E2E échouent avec "Database error"

**Cause:** PostgreSQL n'est pas accessible  
**Solution:**
```bash
# Vérifier que PostgreSQL écoute
psql -U sigasp_admin -d sigasp_main -c "SELECT 1"

# Ou lancer Docker
docker-compose -f infra/docker-compose.yml up -d postgres
```

### Les opérations offline ne se synchronisent pas

**Cause:** LocalStorage corrompu ou IndexedDB inaccessible  
**Solution:**
```bash
# Vider le cache local
F12 → Application → Storage → Clear all
# Puis rafraîchir la page
```

### Message d'erreur "JWT_SECRET invalid en production"

**Cause:** Configuration par défaut utilisée  
**Solution:**
```bash
# Définir dans .env production
JWT_SECRET=votre_clé_256_bits_ou_plus_sécurisée
```

---

## Ressources

- [Documentation architecture](ARCHITECTURE.md)
- [Cahier des charges](CAHIER_DES_CHARGES.md)
- [Decisions d'architecture](DECISIONS.md)
- [Deployment checklist](DEPLOYMENT_CHECKLIST.md)
- [README principal](../README.md)

