# Runbook de déploiement PostgreSQL — Staging & Production

## 1. Objectif

Ce runbook décrit la procédure de déploiement des migrations PostgreSQL et des contrôles post-déploiement pour les environnements **staging** et **production**.

Ce document couvre :

- la préparation de la base
- la validation de la configuration
- l’exécution des migrations
- les vérifications de santé
- le rollback
- le plan d’alerte et de reprise

---

## 2. Pré-requis

### 2.1 Outils requis

- `node` >= 18
- `npm`
- `psql` ou un client PostgreSQL compatible
- accès réseau au cluster PostgreSQL cible
- accès au dépôt et aux variables d’environnement de l’environnement cible

### 2.2 Variables d’environnement obligatoires

Définir avant tout déploiement :

```bash
export NODE_ENV=production
export DATABASE_URL="postgresql://sigasp_admin:***@<host>:5432/sigasp_main"
export JWT_SECRET="<secret robuste>"
export FRONTEND_URL="https://<domain>"
export COOKIE_SECURE=true
```

Pour staging, utiliser un `DATABASE_URL` dédié et **ne jamais** pointer `production` vers une base de test.

En production applicative, utiliser un role PostgreSQL non-owner, sans `BYPASSRLS`, pour le runtime API. Le role d'administration peut rester reserve aux migrations controlees, mais ne doit pas etre le role permanent de l'application.

### 2.3 Vérifications préalables

1. Vérifier que le service cible est accessible.
2. Vérifier que le port `3000` n’est pas occupé sur l’instance cible si le backend est déployé localement.
3. Vérifier que le backend n’expose pas de secrets dans les logs ou les variables d’environnement.
4. Vérifier que le build frontend est prêt pour le déploiement.

---

## 3. Préparation de la base

### 3.1 Backup obligatoire

#### Staging

```bash
pg_dump "$DATABASE_URL" --format=custom --file=/tmp/sigasp-staging-$(date +%Y%m%d%H%M%S).dump
```

#### Production

```bash
pg_dump "$DATABASE_URL" --format=custom --file=/tmp/sigasp-production-$(date +%Y%m%d%H%M%S).dump
```

> En production, exécuter le dump hors heures de pointe et conserver la sauvegarde hors ligne au moins 7 jours.

### 3.2 Contrôles de cohérence

```bash
psql "$DATABASE_URL" -c "SELECT current_database(), current_user;"
psql "$DATABASE_URL" -c "SELECT COUNT(*) AS organizations FROM organizations;"
psql "$DATABASE_URL" -c "SELECT COUNT(*) AS products FROM products;"
```

### 3.3 Vérification du nombre de migrations

```bash
cd backend
npx knex migrate:currentVersion --env production
```

---

## 4. Déploiement staging

### 4.1 Journalisation du déploiement

```bash
export DEPLOYMENT_ID="staging-$(date +%Y%m%d%H%M%S)"
mkdir -p /tmp/sigasp-deployments
echo "$DEPLOYMENT_ID" >/tmp/sigasp-deployments/latest
```

### 4.2 Exécution des migrations

```bash
cd backend
npx knex migrate:latest --env production
```

> Si vous utilisez un fichier `.env` dédié, charger-le avant cette commande.

### 4.3 Vérification des migrations

```bash
cd backend
npx knex migrate:currentVersion --env production
```

### 4.4 Vérification du schéma ciblé

```bash
psql "$DATABASE_URL" -c "\dt stock_ledger"
psql "$DATABASE_URL" -c "\dt payment_ledger"
psql "$DATABASE_URL" -c "\dt device_registry"
psql "$DATABASE_URL" -c "\dt sync_batches"
psql "$DATABASE_URL" -c "\dt sync_conflicts"
```

### 4.5 Smoke tests applicatifs

```bash
curl -sf http://localhost:3000/health
curl -sf http://localhost:3000/status
```

Si l’API exige un token, exécuter :

1. `POST /api/auth/login`
2. récupérer `accessToken`
3. appeler `GET /api/status` avec `Authorization: Bearer <token>`

### 4.6 Vérifications RLS et isolation

En staging, exécuter les contrôles manuels ou automatisés suivants :

- création d’un produit avec un `tenant_id` valide
- lecture d’une ligne appartenant à un autre tenant => refus attendu
- lecture d’une ligne du même tenant => autorisée

### 4.7 Validation fonctionnelle

Vérifier sur staging :

- création paiement
- création stock ledger
- sync batch créé
- vue `v_purchase_finance`
- vue `v_stock_health`

---

## 5. Déploiement production

### 5.1 Gating de production

La production ne doit être lancée que si :

- le backup est validé
- le runbook a été relu
- les tests staging sont passés
- la fenêtre de maintenance est ouverte
- l’équipe de support est informée

### 5.2 Maintenance window

1. Mettre le frontend en mode maintenance si nécessaire
2. Mettre l’API en lecture seule temporaire si l’appareil de déploiement le permet
3. Informer les utilisateurs des opérations de maintenance

### 5.3 Exécution des migrations

```bash
cd backend
npx knex migrate:latest --env production
```

### 5.4 Validation post-déploiement

```bash
curl -sf https://<domain>/health
curl -sf https://<domain>/status
```

### 5.5 Vérifications métier critiques

- stock disponible
- paiement enregistré
- `sync_batches` alimenté
- `stock_balances` cohérent
- `v_purchase_finance` cohérent

### 5.6 Retrait de la maintenance

1. Réactiver le frontend
2. Réactiver les écritures API
3. Informer les utilisateurs de la reprise du service

---

## 6. Rollback

### 6.1 Rollback applicatif

En cas de panne critique après migration :

1. arrêter le service backend
2. restaurer la sauvegarde précédente
3. redéployer la version antérieure
4. vérifier `health` et `status`

### 6.2 Rollback de migration

Si la régression est liée à la migration uniquement et que la sauvegarde est fiable :

```bash
pg_restore --clean --if-exists --dbname "$DATABASE_URL" /tmp/sigasp-production-<backup>.dump
```

### 6.3 Rollback ciblé

Si la problématique est limitée à un composant de sync ou de reporting, utiliser une restauration partielle uniquement après validation du plan de secours et l’accord de l’équipe de production.

---

## 7. Surveillance post-déploiement

### 7.1 Métriques à surveiller

- taux d’erreur 4xx / 5xx
- latence p95 `POST /api/sync`
- latence p95 `POST /api/purchases`
- latence p95 `POST /api/payments`
- nombre de conflits `sync_conflicts`
- nombre de retries `sync_batches.retry_count`
- erreurs de migration et de connexion PostgreSQL

### 7.2 Alertes recommandées

- échec `health`
- `status` indisponible
- augmentation brutale des erreurs API
- hausse des conflits sync
- augmentation du nombre de `FAILED` sur `sync_batches`

---

## 8. Checklist de validation

### Staging

- [ ] backup staging pris
- [ ] migrations appliquées
- [ ] `health` OK
- [ ] `status` OK
- [ ] stock ledger opérationnel
- [ ] payment ledger opérationnel
- [ ] sync engine opérationnel
- [ ] vues métier disponibles
- [ ] RLS vérifié

### Production

- [ ] backup production pris
- [ ] fenêtre de maintenance ouverte
- [ ] migrations appliquées
- [ ] santé API OK
- [ ] sync stable
- [ ] rollout sans incident
- [ ] alerte monitoring active

---

## 9. Commandes de secours

### Vérifier version de migration en cours

```bash
cd backend
npx knex migrate:currentVersion --env production
```

### Réappliquer les migrations en idempotent

```bash
cd backend
npx knex migrate:latest --env production
```

### Vérifier les politiques RLS

```bash
psql "$DATABASE_URL" -c "SELECT schemaname, tablename, policyname FROM pg_policies WHERE tablename IN ('device_registry', 'sync_batches', 'sync_conflicts', 'stock_ledger', 'payment_ledger');"
```

---

## 10. Remarques finales

- Les migrations sont **idempotentes** à travers `IF NOT EXISTS`, `IF EXISTS` et `CREATE OR REPLACE VIEW`.
- Le runbook doit être relu à chaque changement de version majeur.
- Toute anomalie de migration doit être documentée avec le `DEPLOYMENT_ID`, le backup utilisé et les symptômes observés.
