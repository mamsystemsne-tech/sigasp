# TASK-036 — Suppression des mocks applicatifs

## Prompt Codex

Recherche :
```bash
rg "mock|fake|dummy|fixture|Lorem|test@example.com" apps/
```

Analyse chaque occurrence.

Conserve uniquement les fixtures explicitement destinées aux tests/dev.

### Acceptance
Les données fictives ne masquent plus les erreurs d'intégration.
