# V042.1 — COMMANDES

## 1. Installer

```bash
npm ci
```

## 2. Préflight

```bash
node scripts/v042/runtime-preflight.mjs
node scripts/v042/collect-environment.mjs
```

## 3. Base de données

```bash
npm run db:audit
node scripts/db-live-validation.mjs
```

## 4. PostgreSQL avec Compose

```bash
docker compose up -d postgres
```

Puis définir `DATABASE_URL` dans l'environnement d'exécution, sans l'ajouter au dépôt.

## 5. API

Démarrer l'API avec la commande réellement déclarée par le `package.json` du projet,
puis contrôler :

```text
GET /api/v1/health
GET /api/v1/health/ready
```

## 6. Après validation

Conserver les preuves sous `reports/v042/` et ne pas remplacer manuellement les statuts.
