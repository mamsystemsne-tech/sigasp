# SIGASP — V041

**TEMPLATE CLEANING + SIGASP FRONTEND INTEGRATION**

V041 takes the V040 business/API foundation and integrates the audited `TEMPLATE.zip` frontend foundation.

## Start
```bash
npm ci
npm run dev
```

## V041 Validation
```bash
npm run audit:v041
npm run build
npm test
npm run test:e2e
```

## Frontend
The SIGASP business UI is under `apps/web/app/sigasp/`. The Gull AppShell, Sidebar, Topbar, Customizer and design tokens come from the audited TEMPLATE.

## Important
V041 is **INTEGRATION READY — DYNAMIC VALIDATION REQUIRED**. A release-ready status requires fresh build, test, E2E/a11y and Docker evidence.


## Historical V040 Material
# SIGASP — V037 COMPLETE FINAL DELIVERY

SIGASP est livré sous forme de monorepo avec les composants métier, documentation,
qualification, agents IA, prompts, tâches d'exécution et environnements Docker.

## Démarrage Rapide
1. Lire `00_GOVERNANCE/PROJECT_STATUS.md`
2. Lire `01_ARCHITECTURE/ARCHITECTURE.md`
3. Configurer `.env` depuis `07_DEPLOYMENT/env/.env.example`
4. Démarrer PostgreSQL : `docker compose -f 07_DEPLOYMENT/docker-compose.dev.yml up -d`
5. Installer les dépendances des applications.
6. Exécuter migrations et seeds.
7. Démarrer API et Web.
8. Exécuter la qualification décrite dans `08_QUALITY`.

## Statut
V037 est un **dossier de livraison complet et consolidé**.
Le statut Production Ready reste conditionné à l'exécution réelle des Quality Gates.

## Organisation et V042

Depuis V041.10, les dossiers historiques d'analyse/version 00–40 sont regroupés dans
`archive/analysis/00-40/`. Le socle courant reste séparé.

### Prochaine Étape — V042

V042 exécute et documente les validations dynamiques PostgreSQL, API, AT01–AT12,
E2E, sécurité/RBAC, rollback, concurrence, offline/retry et SYSCOHADA révisé.

**Règle : aucun PASS sans preuve d'exécution.**

Voir `START_HERE.md` et `docs/v042/`.

## V042.1 — Runtime Validation

La suite immédiate de V042 est la validation réelle de l'environnement d'exécution.
Voir `docs/v042/V042_1_RUNTIME_VALIDATION.md`.

Aucune preuve n'est simulée : indisponibilité d'une dépendance = `BLOCKED`.

## V042.2 — PostgreSQL Runtime & SYSCOHADA

La validation suivante porte sur PostgreSQL, les migrations et l'intégrité des
référentiels SYSCOHADA révisé. Voir `docs/v042/V042_2_POSTGRESQL_SYSCOHADA.md`.

Aucun compte ou référentiel manquant ne doit être remplacé par une valeur inventée.

## V042.3 — API Runtime & Contract

La phase suivante valide le contrat `/api/v1`, health/readiness, authentification,
RBAC et alignement frontend/API. Voir `docs/v042/V042_3_API_RUNTIME_CONTRACT.md`.

## V042.4 — AT01–AT12

La campagne d'acceptation métier AT01–AT12 est maintenant structurée pour exécution
réelle et collecte de preuves. Voir `docs/v042/V042_4_AT01_AT12_EXECUTION.md`.
