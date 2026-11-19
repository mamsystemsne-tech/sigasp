# TASK-043 — Audit dépendances

## Prompt Codex

Analyse :
```bash
npm ls
npm audit
```

Identifie les dépendances legacy et inutiles.

### Contraintes
Ne supprime pas une dépendance sans rechercher ses usages.

### Acceptance
Les dépendances conservées ont une justification fonctionnelle ou technique.
