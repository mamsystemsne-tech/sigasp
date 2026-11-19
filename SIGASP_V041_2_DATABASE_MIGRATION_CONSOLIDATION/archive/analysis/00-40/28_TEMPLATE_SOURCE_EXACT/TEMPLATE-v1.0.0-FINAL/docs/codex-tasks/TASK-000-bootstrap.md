# TASK-000 — Codex Bootstrap / Preflight

## Prompt Codex

Tu es l'orchestrateur de la migration Gull → TEMPLATE.

Avant d'exécuter TASK-001, inspecte le dépôt réel et vérifie que le contexte nécessaire est présent.

### 1. Identifier le dépôt

```bash
pwd
git status --short
git branch --show-current
git log --oneline -10
find . -maxdepth 3 -type f | sort | head -300
```

### 2. Localiser les sources

```bash
find . -type f \( -name "*.zip" -o -name "*.tar.gz" \) -print
find . -type f \( -name "AGENT.md" -o -name "AGENTS.md" -o -name "copilot-instructions.md" \) -print
```

### 3. Vérifier la documentation de migration

Cherche :

```text
docs/MIGRATION-EXECUTION-PLAN.md
docs/codex-tasks/
```

### 4. Vérifier la stack cible

Identifier les `package.json` et vérifier la présence ou l'absence de :

```text
Next.js
React
Tailwind
MUI
NestJS
Knex
PostgreSQL
Playwright
```

Commandes :

```bash
find . -name package.json -print
rg '"next"|"react"|"tailwind"|"@mui/"|"@nestjs/"|"knex"|"pg"|"playwright"' --glob package.json .
```

### 5. Produire un rapport

Créer :

```text
docs/CODEX-PREFLIGHT.md
```

Le rapport doit contenir :

```text
repository
branch
git status
sources found
migration docs found
target stack status
existing apps
existing tests
blocking issues
recommended next task
```

### Règles

- Ne modifie aucun code applicatif.
- Ne supprime aucun fichier.
- Ne lance aucune migration DB.
- Ne lance aucune commande destructive.
- Si les sources Gull sont absentes, indique `BLOCKED` et précise exactement ce qui manque.
- Si tout est prêt, termine par `READY_FOR_TASK_001`.

### Acceptance

TASK-000 = PASS uniquement si :
1. le dépôt est identifiable ;
2. les sources sont localisées ou explicitement déclarées absentes ;
3. la stack cible est inventoriée ;
4. les instructions Codex sont trouvées ;
5. aucune modification destructive n'a été effectuée.
