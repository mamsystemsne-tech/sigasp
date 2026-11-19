# TASK-035 — Intégration frontend/backend

## Prompt Codex

Remplace progressivement les mocks par les services API réels dans cet ordre :
```text
auth
users
dashboard
invoice
messages
calendar
chat
```

Pour chaque module :
```text
contract
→ frontend service
→ loading
→ success
→ empty
→ error
→ tests
```

### Acceptance
Aucun module migré ne dépend d'un mock silencieux en production.
