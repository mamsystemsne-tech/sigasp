# TASK-044 — Nettoyage legacy

## Prompt Codex

Rechercher :
```bash
rg "@angular|angular|jquery|bootstrap|ngx-|rxjs" .
```

Supprime uniquement les éléments réellement inutilisés.

Après chaque lot :
```bash
npm run lint
npm run test
npm run build
```

### Acceptance
Le runtime TEMPLATE ne dépend plus inutilement des mécanismes Gull legacy.
