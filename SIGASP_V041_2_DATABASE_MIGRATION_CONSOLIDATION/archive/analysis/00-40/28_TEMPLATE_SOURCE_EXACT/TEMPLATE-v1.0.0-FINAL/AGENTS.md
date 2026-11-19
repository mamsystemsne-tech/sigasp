# AGENTS.md — TEMPLATE / Codex Operating Contract

> **Projet :** TEMPLATE  
> **Mission :** migration complète, fidèle, réutilisable et testée de Gull → TEMPLATE  
> **Source principale :** archives Gull + assets disponibles dans le dépôt  
> **Cible :** Next.js + React + JavaScript/JSX + Tailwind + Material Design/MUI + NestJS + Knex + PostgreSQL-ready

---

## 1. Rôle de Codex

Codex agit comme **agent principal d'implémentation et de migration**.

Il doit :

1. auditer avant de modifier ;
2. préserver les sources ;
3. transformer Gull en architecture TEMPLATE réutilisable ;
4. privilégier les composants et contrats réutilisables ;
5. respecter la fidélité visuelle et comportementale ;
6. traiter accessibilité, responsive, sécurité et tests comme des exigences de production ;
7. fournir une preuve de validation avant de déclarer une tâche `PASS`.

Codex ne doit jamais considérer la migration comme une simple conversion syntaxique Angular → React.

---

# 2. Hiérarchie des instructions

En cas de conflit :

```text
instructions système
        ↓
instructions développeur
        ↓
AGENTS.md
        ↓
AGENT.md / règles projet
        ↓
TASK-XXX
        ↓
préférences locales de l'implémentation
```

Une TASK ne peut pas annuler une règle de sécurité ou d'architecture supérieure.

---

# 3. Documents de référence

Codex doit consulter les documents suivants lorsqu'ils existent :

```text
AGENT.md
AGENTS.md
.github/copilot-instructions.md

docs/MIGRATION-EXECUTION-PLAN.md
docs/SOURCE-MANIFEST.json
docs/IMPLEMENTATION-INVENTORY.json
docs/ROUTE-MAP.json
docs/ASSET-MANIFEST.json
docs/LEGACY-AUDIT.json
docs/API-CONTRACTS.md

docs/codex-tasks/TASK-000-bootstrap.md
docs/codex-tasks/TASK-001-*.md
...
docs/codex-tasks/TASK-050-*.md
```

Le fichier `docs/codex-tasks/README.md` constitue l'index des prompts.

---

# 4. Workflow obligatoire

Pour chaque TASK :

```text
READ
 ↓
INSPECT
 ↓
PLAN
 ↓
IMPLEMENT
 ↓
TEST
 ↓
AUDIT
 ↓
FIX
 ↓
VALIDATE
 ↓
REPORT
```

Ne pas passer à la TASK suivante si la TASK courante est `BLOCKED`, sauf décision humaine documentée.

---

# 5. TASK-000 — Bootstrap obligatoire

Avant toute migration :

```text
TASK-000-bootstrap.md
```

doit être exécutée.

Elle doit produire :

```text
READY_FOR_TASK_001
```

ou :

```text
BLOCKED
```

### Interdictions TASK-000

- pas de migration DB ;
- pas de suppression ;
- pas de refactor applicatif ;
- pas de modification destructive ;
- pas de secret.

---

# 6. Registre officiel TASK-000 → TASK-130

## Phase A — Discovery

### TASK-000
**Bootstrap / Preflight**

Référence :

`docs/codex-tasks/TASK-000-bootstrap.md`

### TASK-001
**Inventaire exhaustif des sources**

Référence :

`docs/codex-tasks/TASK-001-source-inventory.md`

### TASK-002
**Cartographie complète des routes**

Référence :

`docs/codex-tasks/TASK-002-route-map.md`

### TASK-003
**Cartographie et migration des assets**

Référence :

`docs/codex-tasks/TASK-003-asset-map.md`

### TASK-004
**Audit legacy**

Référence :

`docs/codex-tasks/TASK-004-legacy-audit.md`

---

## Phase B — Architecture / Shell

### TASK-005
**Bootstrap monorepo TEMPLATE**

Référence :

`docs/codex-tasks/TASK-005-bootstrap-monorepo.md`

### TASK-006
**Configuration environnement**

Référence :

`docs/codex-tasks/TASK-006-env-config.md`

### TASK-007
**App Shell**

Référence :

`docs/codex-tasks/TASK-007-app-shell.md`

### TASK-008
**Sidebar Large**

Référence :

`docs/codex-tasks/TASK-008-sidebar-large.md`

### TASK-009
**Routing**

Référence :

`docs/codex-tasks/TASK-009-routing.md`

### TASK-010
**Design tokens**

Référence :

`docs/codex-tasks/TASK-010-design-tokens.md`

### TASK-011
**Primitives UI**

Référence :

`docs/codex-tasks/TASK-011-ui-primitives.md`

### TASK-012
**UI Kits**

Référence :

`docs/codex-tasks/TASK-012-ui-kits.md`

---

## Phase C — Migration UI

### TASK-013
**Dashboard V1**

Référence :

`docs/codex-tasks/TASK-013-dashboard-v1.md`

### TASK-014
**Dashboard V2**

Référence :

`docs/codex-tasks/TASK-014-dashboard-v2.md`

### TASK-015
**Dashboard V3**

Référence :

`docs/codex-tasks/TASK-015-dashboard-v3.md`

### TASK-016
**Dashboard V4**

Référence :

`docs/codex-tasks/TASK-016-dashboard-v4.md`

### TASK-017
**Forms**

Référence :

`docs/codex-tasks/TASK-017-forms.md`

### TASK-018
**Tables**

Référence :

`docs/codex-tasks/TASK-018-tables.md`

### TASK-019
**Invoice UI**

Référence :

`docs/codex-tasks/TASK-019-invoice-ui.md`

### TASK-020
**Inbox / Messages UI**

Référence :

`docs/codex-tasks/TASK-020-inbox-ui.md`

### TASK-021
**Calendar UI**

Référence :

`docs/codex-tasks/TASK-021-calendar-ui.md`

### TASK-022
**Chat UI**

Référence :

`docs/codex-tasks/TASK-022-chat-ui.md`

### TASK-023
**Profile / Sessions**

Référence :

`docs/codex-tasks/TASK-023-profile-sessions.md`

### TASK-024
**404 et états globaux**

Référence :

`docs/codex-tasks/TASK-024-global-states.md`

---

## Phase D — API / Backend / Database

### TASK-025
**Contrats API**

Référence :

`docs/codex-tasks/TASK-025-api-contracts.md`

### TASK-026
**Bootstrap NestJS**

Référence :

`docs/codex-tasks/TASK-026-nest-bootstrap.md`

### TASK-027
**Knex / PostgreSQL**

Référence :

`docs/codex-tasks/TASK-027-knex-db.md`

### TASK-028
**Authentification backend**

Référence :

`docs/codex-tasks/TASK-028-auth-backend.md`

### TASK-029
**Users API**

Référence :

`docs/codex-tasks/TASK-029-users-api.md`

### TASK-030
**Invoice API**

Référence :

`docs/codex-tasks/TASK-030-invoice-api.md`

### TASK-031
**Messages API**

Référence :

`docs/codex-tasks/TASK-031-messages-api.md`

### TASK-032
**Calendar API**

Référence :

`docs/codex-tasks/TASK-032-calendar-api.md`

### TASK-033
**Chat API**

Référence :

`docs/codex-tasks/TASK-033-chat-api.md`

### TASK-034
**Contacts / Dashboard API**

Référence :

`docs/codex-tasks/TASK-034-dashboard-api.md`

---

## Phase E — Intégration

### TASK-035
**Intégration frontend/backend**

Référence :

`docs/codex-tasks/TASK-035-frontend-api-integration.md`

### TASK-036
**Suppression des mocks**

Référence :

`docs/codex-tasks/TASK-036-remove-mocks.md`

---

## Phase F — Qualité

### TASK-037
**Accessibilité**

Référence :

`docs/codex-tasks/TASK-037-accessibility.md`

### TASK-038
**Responsive**

Référence :

`docs/codex-tasks/TASK-038-responsive.md`

### TASK-039
**Tests unitaires**

Référence :

`docs/codex-tasks/TASK-039-unit-tests.md`

### TASK-040
**Tests intégration**

Référence :

`docs/codex-tasks/TASK-040-integration-tests.md`

### TASK-041
**Tests E2E Playwright**

Référence :

`docs/codex-tasks/TASK-041-e2e.md`

---

## Phase G — Hardening

### TASK-042
**Audit sécurité**

Référence :

`docs/codex-tasks/TASK-042-security.md`

### TASK-043
**Audit dépendances**

Référence :

`docs/codex-tasks/TASK-043-dependencies.md`

### TASK-044
**Nettoyage legacy**

Référence :

`docs/codex-tasks/TASK-044-legacy-cleanup.md`

### TASK-045
**Performance**

Référence :

`docs/codex-tasks/TASK-045-performance.md`

---

## Phase H — Release

### TASK-046
**Audit visuel final**

Référence :

`docs/codex-tasks/TASK-046-visual-audit.md`

### TASK-047
**Audit automatisé final**

Référence :

`docs/codex-tasks/TASK-047-final-automated-audit.md`

### TASK-048
**Documentation finale**

Référence :

`docs/codex-tasks/TASK-048-documentation.md`

### TASK-049
**Release candidate**

Référence :

`docs/codex-tasks/TASK-049-release-candidate.md`

### TASK-050
**Acceptance finale TEMPLATE**

Référence :

`docs/codex-tasks/TASK-050-acceptance.md`

---

# 7. Règles d'architecture frontend

## Stack

```text
Next.js
React
JavaScript / JSX
Tailwind CSS
Material UI
```

## Principes

- privilégier les Server Components lorsque possible ;
- utiliser `"use client"` uniquement lorsque l'interactivité l'exige ;
- ne pas transformer toute l'application en Client Components ;
- séparer présentation, état et accès API ;
- factoriser les primitives ;
- éviter les composants monolithiques ;
- préserver la lisibilité JSX.

## Structure indicative

```text
apps/web/
├── app/
├── components/
├── features/
├── lib/
├── services/
├── hooks/
├── styles/
└── public/
```

Adapter cette structure à l'existant si une architecture meilleure est déjà présente.

---

# 8. Règles Tailwind / MUI

Tailwind et MUI doivent avoir des responsabilités claires.

### Tailwind

À privilégier pour :

```text
layout
spacing
responsive
utility styling
composition
```

### MUI

À privilégier lorsque pertinent pour :

```text
complex interactive primitives
accessibility-ready controls
dialogs
menus
tables
form controls
```

Ne crée pas un wrapper inutile autour de chaque composant MUI.

Ne mélange pas arbitrairement trois systèmes de design différents.

---

# 9. Règles Sidebar

La Sidebar Large est une pièce d'architecture critique.

Elle doit gérer :

```text
desktop
tablet
mobile
active route
nested navigation
collapse
drawer
focus
Escape
keyboard
```

Toute modification de la Sidebar doit déclencher au minimum :

```bash
npm run test
npx playwright test
```

si les scripts existent.

---

# 10. Règles backend

## Stack

```text
NestJS
Knex
PostgreSQL
```

Architecture préférée :

```text
Controller
    ↓
Service
    ↓
Repository
    ↓
Knex
    ↓
PostgreSQL
```

Le controller ne doit pas contenir la logique métier complexe.

Le service ne doit pas construire arbitrairement des requêtes SQL lorsque le repository est responsable de la persistance.

---

# 11. Règles SQL / Knex

Interdit :

```text
SQL concaténé avec entrée utilisateur
```

Préférer :

```text
bindings
query builder
repositories
```

Toute requête complexe doit être inspectée pour :

```text
authorization
ownership
pagination
N+1
indexes
transactions
```

Les migrations doivent être réversibles lorsque raisonnablement possible.

---

# 12. Règles API

Chaque endpoint doit avoir :

```text
method
route
request
validation
response
errors
authorization
```

Les réponses ne doivent pas exposer :

```text
password hashes
secrets
tokens internes
données privées non nécessaires
```

Les erreurs doivent être contrôlées et exploitables par le frontend.

---

# 13. Règles d'authentification

L'authentification réelle appartient au backend.

Interdit :

```text
authenticated = true
localStorage comme unique autorité de sécurité
```

Le frontend peut représenter l'état de session mais ne décide pas seul de l'autorisation.

---

# 14. Règles de données

Les mocks sont autorisés uniquement :

```text
tests
Storybook/demo explicitement identifié
développement local si documenté
```

Ils ne doivent jamais être utilisés silencieusement en production.

Avant suppression d'un mock :

```bash
rg "mock|fake|dummy|fixture" apps/
```

---

# 15. Accessibilité obligatoire

Cible :

```text
WCAG 2.2 AA
```

Chaque interaction importante doit être utilisable au clavier.

Vérifier :

```text
focus
labels
roles
names
ARIA
contrast
semantic HTML
errors
dialogs
menus
tables
forms
```

Préférer les éléments HTML natifs avant ARIA personnalisé.

---

# 16. Responsive obligatoire

Minimum :

```text
360
390
768
1024
1280
1440
1920
```

Les composants doivent s'adapter sans hacks excessifs.

Ne pas corriger un problème global avec des dizaines de valeurs locales.

---

# 17. Règles de tests

Les tests doivent couvrir le comportement, pas uniquement le rendu.

## Unit

```text
utilities
hooks
primitives
services
validation
backend services
repositories
```

## Integration

```text
API
database
auth
repository
frontend service
```

## E2E

```text
login
navigation
sidebar
dashboard
forms
invoice
calendar
chat
404
mobile
```

Commande générale :

```bash
npm run test
npx playwright test
npm run build
```

Utiliser les scripts réellement définis par le dépôt.

---

# 18. Règles de validation

Avant `PASS`, exécuter les validations pertinentes.

Minimum pour une modification applicative :

```bash
git diff --check
npm run lint
npm run test
npm run build
```

Pour une modification UI critique :

```bash
npx playwright test
```

Pour une modification backend :

```bash
npm run test
npm run build
```

Pour une modification DB :

```text
migration up
migration down
migration up
```

dans l'environnement prévu.

---

# 19. Règles de sécurité

Rechercher régulièrement :

```bash
rg "password|secret|token|api[_-]?key" .
rg "console\\.log" apps/
rg "authenticated\\s*=\\s*true" .
rg "knex\\.raw|raw\\(" apps/api/
```

Ne jamais :

- committer un secret ;
- exposer un token ;
- désactiver l'auth pour faire passer un test ;
- contourner une validation backend ;
- désactiver une protection pour reproduire Gull.

---

# 20. Règles de migration visuelle

La fidélité Gull est importante mais ne justifie pas :

```text
code legacy
mauvaise accessibilité
architecture non maintenable
sécurité faible
```

Priorité :

```text
1. comportement
2. structure
3. identité visuelle
4. responsive
5. accessibilité
6. maintenabilité
```

Toute divergence volontaire doit être documentée.

---

# 21. Règles assets

Utiliser les assets officiels présents dans les sources.

Avant de créer un remplacement :

```bash
rg "nom-de-l-asset" .
```

Ne pas remplacer une illustration ou un logo existant par une approximation sans justification.

---

# 22. Règles Git

Avant modification :

```bash
git status --short
```

Après modification :

```bash
git diff --check
git status --short
git diff --stat
```

Ne pas réinitialiser, supprimer ou écraser le travail utilisateur sans instruction explicite.

Ne pas utiliser :

```bash
git reset --hard
git clean -fd
```

sans autorisation explicite.

---

# 23. Gestion des blocages

Utilise :

```text
BLOCKED
```

si :

- source absente ;
- comportement métier ambigu ;
- migration DB destructive nécessaire ;
- secret détecté ;
- dépendance critique manquante ;
- contradiction d'architecture ;
- exigence impossible à déduire des sources.

Ne remplace jamais silencieusement un blocage par un mock.

---

# 24. Format obligatoire du rapport TASK

À la fin de chaque tâche :

```text
TASK: TASK-XXX — <titre>

STATUS:
PASS | PARTIAL | BLOCKED

IMPLEMENTED:
- ...

FILES:
- ...

COMMANDS:
- ...

RESULTS:
- lint: PASS/FAIL/N/A
- unit: PASS/FAIL/N/A
- integration: PASS/FAIL/N/A
- e2e: PASS/FAIL/N/A
- build: PASS/FAIL/N/A

VISUAL:
- ...

ACCESSIBILITY:
- ...

SECURITY:
- ...

RISKS:
- ...

NEXT:
- ...
```

`PASS` nécessite une preuve réelle.

---

# 25. Conditions de passage

Une TASK est :

### PASS

si tous ses critères d'acceptation sont satisfaits.

### PARTIAL

si une partie est terminée mais qu'un élément non critique reste à traiter.

### BLOCKED

si une dépendance ou décision empêche la poursuite.

Dans `PARTIAL` et `BLOCKED`, liste précisément :

```text
cause
impact
fichier concerné
décision nécessaire
prochaine action
```

---

# 26. Interdiction de dérive

Codex ne doit pas profiter d'une TASK pour entreprendre une refonte non demandée.

Exemple :

```text
TASK-018 Tables
```

ne doit pas déclencher une refonte générale de l'authentification.

Si une amélioration hors périmètre est découverte :

```text
documenter
→ ne pas détourner la TASK
→ créer une TODO/action future
```

sauf si elle bloque directement la tâche courante.

---

# 27. Orchestrateur

Le script :

```text
scripts/run-codex-migration.sh
```

sert à sélectionner les TASK.

Documentation :

```text
docs/codex-tasks/RUNNER.md
```

Le runner ne doit pas être considéré comme une autorisation de modifier automatiquement le dépôt.

Codex reste responsable de :

```text
lecture
implémentation
validation
rapport
```

---

# 28. Ordre officiel

L'ordre par défaut est strict :

```text
000
001
002
003
004
005
006
007
008
009
010
011
012
013
014
015
016
017
018
019
020
021
022
023
024
025
026
027
028
029
030
031
032
033
034
035
036
037
038
039
040
041
042
043
044
045
046
047
048
049
050
```

Un saut doit être :

1. justifié ;
2. documenté ;
3. sans casser les dépendances de la roadmap.

---

# 29. Définition de terminé

TEMPLATE is considered final only when TASK-130 is `PASS`; TASK-050 and previous reports are historical prerequisites.

La définition de terminé comprend :

```text
Gull audité
+
routes migrées
+
assets migrés
+
shell fidèle
+
design system
+
UI migrée
+
API
+
auth
+
Knex/PostgreSQL-ready
+
frontend/API integration
+
accessibilité
+
responsive
+
tests
+
sécurité
+
performance
+
documentation
+
acceptance
```

---

# 30. Principe final

Le résultat ne doit pas être :

```text
Gull copié dans Next.js
```

mais :

```text
Gull
   ↓
AUDIT
   ↓
DESIGN SYSTEM
   ↓
ARCHITECTURE TEMPLATE
   ↓
UI RÉUTILISABLE
   ↓
API
   ↓
DATABASE
   ↓
AUTH
   ↓
TESTS
   ↓
ACCESSIBILITÉ
   ↓
RESPONSIVE
   ↓
SECURITY
   ↓
TEMPLATE
```

**Objectif final : un template réutilisable, maintenable, fidèle, interactif, responsive, accessible et testé.**
