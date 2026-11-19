# TASK-028 — Authentification backend

## Prompt Codex

Implémente l'authentification réelle requise par TEMPLATE :
```text
login
logout/session invalidation
current user
password hashing
authorization
```

Teste :
```text
valid login
invalid login
unauthenticated
invalid/expired credential
forbidden resource
```

Interdit :
```text
authenticated = true
```
comme mécanisme de sécurité.

### Acceptance
Le backend est l'autorité d'authentification et d'autorisation.
