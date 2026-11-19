# TASK-007 — App Shell

## Prompt Codex

Construis le shell global de TEMPLATE à partir de Gull Sidebar Large.

### Composants cibles
```text
AppShell
Topbar
Sidebar
MainContent
```

### Exigences
- fidélité de structure
- responsive
- séparation claire layout/contenu
- navigation indépendante
- aucun overflow involontaire

### Validation
```bash
npm run lint
npm run test
npm run build
```

### Acceptance
Le shell fonctionne sans écran métier et sert de fondation aux routes suivantes.
