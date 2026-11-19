# TASK-037 — Audit accessibilité

## Prompt Codex

Audite :
```text
keyboard
focus
ARIA
labels
contrast
semantic HTML
dialogs
menus
forms
tables
```

Corrige d'abord les composants partagés.

### Validation
```bash
npm run lint
npm run test
npx playwright test
```

### Acceptance
Les parcours critiques sont utilisables au clavier et les erreurs d'accessibilité majeures sont corrigées.
