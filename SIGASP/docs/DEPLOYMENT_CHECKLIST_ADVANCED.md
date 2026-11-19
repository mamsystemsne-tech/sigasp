# Checklist Déploiement - SIGASP SaaS

**Version:** 2.0  
**Date:** 21 mai 2026  
**Audience:** DevOps, Administrateurs système, Équipe infrastructure  
**Environnement cible:** Production multi-tenant

---

## Phase 1: Vérifications préalables de sécurité {#phase-1}

### Secrets et Configuration

- [ ] **JWT_SECRET** défini (≥64 caractères alphanumériques)
  - Générer: `openssl rand -base64 48`
  - Stocker dans: Secret Manager (Vault/AWS Secrets/Azure KeyVault)
  - **JAMAIS en clair dans .env**

- [ ] **DATABASE_URL** configurée avec credentials PostgreSQL production
  - Format: `postgresql://user:password@host:5432/database`
  - User créé avec permissions strictes (lecture+écriture base métier seulement)
  - **Test connexion:** `psql "$DATABASE_URL" -c "SELECT version()"`

- [ ] **FRONTEND_URL** défini vers le domaine de production
  - Ex: `https://sigasp.example.com`
  - CORS configuré strictement

- [ ] **DB_PASSWORD** changé depuis défaut `change_me`

- [ ] **COOKIE_SECURE=true** en production
  - Force cookies HTTPS uniquement

- [ ] **NODE_ENV=production** défini

### Certificats et HTTPS

- [ ] Certificat SSL/TLS valide obtenu (Let's Encrypt ou CA)
- [ ] Certificat installé sur reverse proxy (Nginx)
- [ ] Expiration certificat = J+30 minimum
- [ ] Politique de renouvellement automatique en place (cert-bot)
- [ ] Redirection HTTP → HTTPS activée

### Variables d'environnement

```bash
# .env.production (JAMAIS committé)
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Database
DATABASE_URL=postgresql://produser:xxxx@prod-db.example.com:5432/sigasp_prod
DB_PASSWORD=xxxx

# JWT & Auth
JWT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
JWT_EXPIRES_IN=30m
REFRESH_TOKEN_EXPIRES_IN_DAYS=30
REFRESH_TOKEN_COOKIE_NAME=sigasp_refresh_prod

# Frontend
FRONTEND_URL=https://sigasp.example.com
VITE_API_URL=https://sigasp.example.com/api

# Security
COOKIE_SECURE=true
COOKIE_DOMAIN=.example.com
COOKIE_SAMESITE=strict

# Observability
LOG_LEVEL=info
SENTRY_DSN=https://xxxxx@sentry.io/yyyyy
```

- [ ] Toutes les variables ci-dessus définis
- [ ] Aucun secret en clair dans Git
- [ ] Secret Manager configuré
- [ ] Rotation des secrets programmée (90 jours max)

---

## Phase 2: Préparation de la base de données {#phase-2}

### PostgreSQL 15+ Production

- [ ] PostgreSQL déployé sur serveur/cloud dédié
- [ ] Version: `SELECT version()` montre PostgreSQL 15+
- [ ] Haute disponibilité: Replication ou cloud RDS/Azure Database activée
- [ ] Backups quotidiens configurés (rétention 30 jours min)
- [ ] Plan de récupération catastrophe testé

### Utilisateur et permissions

```bash
# Créer utilisateur prod (restriction stricte)
CREATE USER sigasp_prod WITH PASSWORD 'xxxxx';

# Baser de données
CREATE DATABASE sigasp_prod OWNER sigasp_prod;

# Permissions minimales (lecture/écriture base métier)
GRANT CONNECT ON DATABASE sigasp_prod TO sigasp_prod;
\c sigasp_prod
GRANT USAGE ON SCHEMA public TO sigasp_prod;
GRANT CREATE ON SCHEMA public TO sigasp_prod;
```

- [ ] Utilisateur prod créé avec permissions strictes
- [ ] TEST: `psql -U sigasp_prod -d sigasp_prod -c "SELECT 1"` ✓
- [ ] Utilisateur admin séparé pour migrations
- [ ] Pas de superuser PostgreSQL utilisé par l'app

### Migrations et seed

```bash
cd backend

# Lancer toutes les migrations
npm run db:init

# Charger données de seed (comptes admin, configs)
npm run db:seed

# Vérifier schéma
psql "$DATABASE_URL" -c "\dt public.*"
```

- [ ] Migrations executées sans erreur
- [ ] Schéma complet présent (tables métier + audit)
- [ ] Données de seed chargées (admin@sigasp.local créé)
- [ ] Compte seed remplacé ou désactivé avant production réelle
- [ ] Audit logs table vide (sera remplie au runtime)

### Row Level Security (RLS) - Multi-tenant

```sql
-- Vérifier que RLS est activé par table
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;
```

- [ ] RLS activé sur tables tenant-sensitive:
  - `products`
  - `suppliers`
  - `stock_entries`
  - `purchases`
  - `payments`
  - `audit_logs`
- [ ] Politiques RLS testées (voir tests intégration backend)

---

## Phase 3: Build et artefacts {#phase-3}

### Backend

```bash
cd backend

# Vérifier les dépendances
npm audit fix --production

# Tests avant build
npm test
# Cible: Tous les tests passent (minimum 48)
# Couverture: ≥80% sur zones critiques (auth, rbac, sync)

# Build
npm run build
# OU: no build needed (Node.js direct execution)
```

- [ ] Audit npm: aucune vulnérabilité critique
- [ ] Tests: tous les 48+ tests passent
- [ ] Couverture: ≥80% auth, RBAC, multi-tenant, sync
- [ ] Pas de console.log() en production (utiliser logger)
- [ ] Aucun process.exit() sans graceful shutdown

### Frontend

```bash
cd frontend

# Vérifier dépendances
npm audit fix --production

# Build production
npm run build
# Génère dist/

# Vérifier artefacts
ls -lah dist/
# dist/index.html
# dist/assets/*.js
# dist/assets/*.css
# dist/assets/*.wasm (sql.js)
```

- [ ] Build réussi sans warning critique
- [ ] Fichier index.html présent
- [ ] Tous les assets présents (JS, CSS, WASM)
- [ ] Bundle size raisonnable:
  - index.js: < 500KB gzip
  - charts.js: < 150KB gzip
  - Total gzip: < 2MB

### Artefacts Docker (optionnel)

```bash
cd backend
docker build -t sigasp-backend:1.0.0 .
docker run --rm sigasp-backend:1.0.0 npm start --help

cd ../frontend
docker build -t sigasp-frontend:1.0.0 .
docker run --rm sigasp-frontend:1.0.0 npm run preview
```

- [ ] Images Docker construites sans erreur
- [ ] Tags versionnés (`1.0.0`)
- [ ] Images poussées vers registre privé

---

## Phase 4: Déploiement infrastructure {#phase-4}

### Serveurs et réseau

- [ ] **Backend:** Serveur Node.js ou conteneur avec ≥2GB RAM, ≥2 CPU cores
- [ ] **Nginx:** Reverse proxy configuré, écoute 80 + 443
- [ ] **PostgreSQL:** Serveur dédié ou cloud DB avec ≥10GB SSD
- [ ] **Domaine DNS:** A records pointent vers IP serveur
- [ ] **Pare-feu:** Ports autorisés uniquement (3000 backend interne, 80/443 publics)

### Nginx reverse proxy

```nginx
# /etc/nginx/sites-available/sigasp.example.com

upstream sigasp_backend {
  server 127.0.0.1:3000;
  keepalive 64;
}

server {
  listen 80;
  server_name sigasp.example.com;
  return 301 https://$server_name$request_uri;
}

server {
  listen 443 ssl http2;
  server_name sigasp.example.com;

  ssl_certificate /etc/letsencrypt/live/sigasp.example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/sigasp.example.com/privkey.pem;
  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_ciphers HIGH:!aNULL:!MD5;

  # Compression
  gzip on;
  gzip_types text/plain text/css application/json application/javascript;

  # Frontend statique
  location / {
    root /var/www/sigasp/dist;
    try_files $uri $uri/ /index.html;
    expires 1d;
  }

  # API backend
  location /api {
    proxy_pass http://sigasp_backend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
  }

  # Health check
  location /health {
    proxy_pass http://sigasp_backend;
    access_log off;
  }
}
```

- [ ] Nginx configuré avec reverse proxy backend
- [ ] SSL/TLS activé (https://)
- [ ] Compression gzip activée
- [ ] Frontend assets servis statiquement avec cache
- [ ] API /api proxy vers backend
- [ ] Health checks accessibles

### Systemd service (Linux)

```ini
# /etc/systemd/system/sigasp-backend.service

[Unit]
Description=SIGASP Backend
After=network.target postgresql.service

[Service]
Type=simple
User=sigasp
WorkingDirectory=/opt/sigasp/backend
Environment="NODE_ENV=production"
EnvironmentFile=/opt/sigasp/backend/.env
ExecStart=/usr/bin/node src/server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=sigasp-backend

[Install]
WantedBy=multi-user.target
```

- [ ] Service systemd créé et activé
- [ ] `sudo systemctl enable sigasp-backend`
- [ ] `sudo systemctl start sigasp-backend`
- [ ] `sudo systemctl status sigasp-backend` = active

### Docker Compose (alternative)

```bash
# /opt/docker-compose.yml
cd /opt
docker-compose up -d

# Vérifier containers
docker-compose ps
docker logs sigasp-backend
docker logs sigasp-frontend
```

- [ ] docker-compose.yml configuré (infra/docker-compose.yml)
- [ ] Containers démarrés et actifs
- [ ] Logs OK (aucune erreur critique)

---

## Phase 5: Tests de déploiement {#phase-5}

### Vérification des endpoints

```bash
# Health check
curl -s https://sigasp.example.com/health | jq

# Frontend accessible
curl -s https://sigasp.example.com | grep -q "SIGASP" && echo "OK"

# API status
curl -s -H "Authorization: Bearer token" https://sigasp.example.com/api/status
```

- [ ] GET /health retourne 200 + JSON valide
- [ ] Frontend /index.html accessible
- [ ] API /api/status retourne 200
- [ ] Certificat SSL valide (0 warning navigateur)

### Tests d'authentification

```bash
# Login
curl -X POST https://sigasp.example.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@sigasp.local","password":"Admin123!"}'

# Réponse attendue:
# {
#   "accessToken": "eyJhbGc...",
#   "refreshToken": "...",
#   "user": { "id": 1, "email": "admin@sigasp.local", "role": "SUPER_ADMIN" }
# }
```

- [ ] Login avec admin@sigasp.local / Admin123! ✓
- [ ] AccessToken retourné
- [ ] RefreshToken stocké en cookie httpOnly
- [ ] User object inclus dans réponse

### Tests frontend

```bash
# Ouvrir dans le navigateur
https://sigasp.example.com

# Actions:
# 1. Se connecter (admin@sigasp.local / Admin123!)
# 2. Accéder Tableau de bord
# 3. Naviguer Produits, Fournisseurs, Stock, Paiements
# 4. Créer un produit test
# 5. Vérifier que modifications reflètent immédiatement
```

- [ ] Frontend charge sans erreur JavaScript
- [ ] Login fonctionne, redirection tableau de bord
- [ ] Tous les modules chargent
- [ ] CRUD produits/fournisseurs/stock fonctionne
- [ ] Pagination/filtrage réactifs

### Tests de synchronisation offline

```bash
# Navigateur (F12 → Application → Service Workers)
# 1. Charger page
# 2. Network → Offline
# 3. Créer produit
# 4. Vérifier: message "En attente de synchronisation"
# 5. Network → Online
# 6. Panel sync → "Synchroniser maintenant"
# 7. Vérifier: produit créé
```

- [ ] Service Worker enregistré
- [ ] Offline mode détecté
- [ ] Queue locale fonctionne
- [ ] Sync retroactive réussit
- [ ] Pas de data loss

---

## Phase 6: Monitoring et observabilité {#phase-6}

### Logs structurés

```bash
# Vérifier les logs
journalctl -u sigasp-backend -f

# Format attendu:
# {"level":30,"time":1779399668249,"reqId":"req-1",...}
```

- [ ] Logs structurés JSON activés
- [ ] Champs: level, time, reqId, method, url, userId, statusCode
- [ ] Logs envoyés à ELK stack / Grafana Loki / CloudWatch

### Métriques Prometheus (optionnel)

```bash
# GET /metrics retourne format Prometheus
curl https://sigasp.example.com/metrics

# Métriques clés:
# - http_requests_total
# - http_request_duration_seconds
# - db_query_duration_seconds
# - auth_failures_total
```

- [ ] Endpoint /metrics accessible
- [ ] Métriques Prometheus exposées
- [ ] Scrape job Prometheus configuré
- [ ] Dashboards Grafana créés

### Alertes (optionnel mais recommandé)

```yaml
# prometheus-rules.yml
groups:
  - name: sigasp
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
        for: 5m
        
      - alert: BackendDown
        expr: up{job="sigasp-backend"} == 0
        for: 1m
```

- [ ] Alertes configurées pour:
  - Taux d'erreur > 5%
  - Backend down
  - Latence API > 2s
  - Erreurs DB

---

## Phase 7: Sécurité en production {#phase-7}

### OWASP Top 10

- [ ] **Injection:** SQL paramétré uniquement (Knex.js) ✓
- [ ] **Broken auth:** Tokens JWT + refresh, sessions httpOnly ✓
- [ ] **Sensitive data:** HTTPS forced, encryption at rest (TLS + DB backup chiffré)
- [ ] **XML external entities:** Parser XMLrestrict + validation
- [ ] **Access control:** RBAC + multi-tenant RLS ✓
- [ ] **Security misconfiguration:** Env vars vs hardcoded ✓
- [ ] **XSS:** React échappes par défaut, CSP headers ✓
- [ ] **Insecure deserialization:** Aucun deserialize() non sécurisé
- [ ] **Broken components:** npm audit, dépendances à jour ✓
- [ ] **Insufficient logging:** Audit logs append-only ✓

### Headers sécurité (Nginx + Fastify Helmet)

```nginx
# Dans Nginx ou via fastify plugin
add_header X-Content-Type-Options nosniff;
add_header X-Frame-Options DENY;
add_header X-XSS-Protection "1; mode=block";
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'";
```

- [ ] Headers sécurité présents (X-Frame-Options, CSP, HSTS)
- [ ] Rate limiting activé (ex: 100 req/min par IP)
- [ ] CORS strict (origins whitelist)
- [ ] Helmet plugin activé côté Fastify

### Audit logs

```bash
# Vérifier logs audit après une action (login, create, delete)
psql "$DATABASE_URL" -c "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 5;"

# Colonnes attendues:
# id, organization_id, user_id, action, resource_type, resource_id, changes, ip_address, created_at
```

- [ ] Audit logs enregistrés pour:
  - Login/logout
  - Create/update/delete ressources
  - Export de données
  - Changements de permissions
- [ ] Audit logs append-only (immutable)
- [ ] Accès audit logs restreint (admin + auditors)

---

## Phase 8: Données et intégrité {#phase-8}

### Sauvegarde et restore

```bash
# Backup quotidien
pg_dump "$DATABASE_URL" > /backups/sigasp_$(date +%Y%m%d).sql

# Compression
gzip /backups/sigasp_*.sql

# Test de restore (dans une BD test)
createdb sigasp_test
psql sigasp_test < /backups/sigasp_latest.sql.backup
```

- [ ] Backups PostgreSQL quotidiens (rétention 30 jours)
- [ ] Backups chiffrés (GPG ou cloud encryption)
- [ ] Test restore réussi (1/mois minimum)
- [ ] RTO ≤ 1h, RPO ≤ 15min définis

### Intégrité données

```bash
# Vérifier pas de NULL inattendus
psql "$DATABASE_URL" -c "
  SELECT table_name, column_name 
  FROM information_schema.columns 
  WHERE table_schema='public' 
  AND is_nullable='YES'
  ORDER BY table_name;
"

# Vérifier constraints (PK, FK)
psql "$DATABASE_URL" -c "
  SELECT constraint_name, constraint_type 
  FROM information_schema.table_constraints 
  WHERE table_schema='public';
"
```

- [ ] Constraints (PK, FK) présents
- [ ] Colonnes sensibles non-nullable
- [ ] Pas de orphan records (FK violées)
- [ ] Indexes créés sur colonnes filtrées

---

## Phase 9: Performance et charge {#phase-9}

### Benchmarks de base

```bash
# Load test simple (10 utilisateurs, 100 requêtes)
ab -n 100 -c 10 https://sigasp.example.com/health

# Réponse esperée: < 500ms par req, 99th percentile < 1s
```

- [ ] Latence API < 500ms (p50)
- [ ] Latence API < 2s (p99)
- [ ] Frontend load time < 3s
- [ ] DB query < 100ms (p95)

### Cache stratégies

- [ ] Frontend assets: `Cache-Control: max-age=86400` (24h)
- [ ] API responses: Cache-Control selon ressource (products: 5min)
- [ ] Database query cache (Redis optionnel)

---

## Phase 10: Documentation et handover {#phase-10}

### Documentation déploiement

- [ ] Procédure deployment écrite + testée
- [ ] Runbook alertes produit
- [ ] Contrats SLA documentés (uptime, latency)
- [ ] Escalade produit définie (support L1/L2/L3)

### Support et monitoring

- [ ] Oncall setup: notifications Slack/PagerDuty
- [ ] Dashboards Grafana publiques/équipe
- [ ] Documentation des modules (OpenAPI/Swagger)
- [ ] Logs accessibles (ELK, Grafana Loki, CloudWatch)

### Formation équipe

- [ ] DevOps/SRE: Infra, deployment, scaling
- [ ] Support: Troubleshooting courant, logs
- [ ] Product: Fonctionnalités, limites, SLA

---

## Phase 11: Go-live {#phase-11}

### 48h avant launch

- [ ] Communication interne OK (équipes informées)
- [ ] Plan de rollback préparé
- [ ] Baseline de performance établie
- [ ] Audit final de sécurité réalisé

### Au moment du launch

- [ ] Flag feature: production mode ON
- [ ] DNS cutover (mise à jour A records)
- [ ] SSL cert valid
- [ ] Monitoring actif (tous les dashboards visibles)
- [ ] Équipe on-call présente

### Post-launch (J+1)

- [ ] Aucune erreur critique 500
- [ ] Latency stable < 500ms
- [ ] Users authentifiés avec succès
- [ ] Operationes métier complètes (create, read, update, delete)
- [ ] Sync offline fonctionne

### Post-launch (semaine 1)

- [ ] Pas de data loss
- [ ] Backups automatiques OK
- [ ] Aucune fuite de données/secrets
- [ ] Audit logs complets
- [ ] Users feedback recueilli

---

## Rollback (en cas de problème)

### Procédure rollback

```bash
# 1. Arrêter le service
sudo systemctl stop sigasp-backend

# 2. Revenir à version stable
git checkout tags/v1.0.0-stable
npm install --production

# 3. Redémarrer
sudo systemctl start sigasp-backend

# 4. Vérifier
curl https://sigasp.example.com/health

# 5. Alerter équipe
```

- [ ] Version précédente identifiée et testée
- [ ] Rollback executable < 10 minutes
- [ ] Pas de data loss si rollback < 15min

---

## Sign-off

- [ ] **DevOps/SRE:** ________________ Date: _____
- [ ] **Product Manager:** ________________ Date: _____
- [ ] **Security Officer:** ________________ Date: _____
- [ ] **CTO/Tech Lead:** ________________ Date: _____

---

## Ressources

- [Guide test manuel](GUIDE_TEST_MANUEL.md)
- [Architecture](ARCHITECTURE.md)
- [Cahier des charges](CAHIER_DES_CHARGES.md)
- [Decisions architecture](DECISIONS.md)
- [Archives documentaires](archive/README.md)
