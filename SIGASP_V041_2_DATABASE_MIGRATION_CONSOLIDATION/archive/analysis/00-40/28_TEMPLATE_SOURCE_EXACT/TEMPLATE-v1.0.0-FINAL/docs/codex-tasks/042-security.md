# TASK-042 — Audit sécurité

## Prompt Codex

Rechercher :
```bash
rg "password|secret|token|api[_-]?key" .
rg "authenticated\s*=\s*true" .
rg "console\.log" apps/
rg "knex\.raw|raw\(" apps/api/
```

Auditer :
```text
secrets
auth
authorization
SQL injection
CORS
validation
logging
error exposure
```

### Acceptance
Aucune faille évidente non traitée n'est laissée sans justification.
