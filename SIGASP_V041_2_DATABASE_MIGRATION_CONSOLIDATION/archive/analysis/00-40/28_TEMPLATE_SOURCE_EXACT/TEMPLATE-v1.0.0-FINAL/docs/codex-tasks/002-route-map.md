# TASK-002 — Cartographie complète des routes

## Prompt Codex

À partir de l'inventaire TASK-001, construis la cartographie source → cible des routes Gull.

### Rechercher
```bash
rg "path:|routerLink|router|route" .migration/source
```

Identifier notamment les dashboards, UI kits, forms, invoice, inbox, calendar, chat, tables, profile, sessions et 404 lorsqu'ils existent réellement.

### Créer
```text
docs/ROUTE-MAP.json
```

Pour chaque route :
```text
source
target
components
assets
services
interactions
responsive
tests
status
```

### Contraintes
- Ne pas inventer de routes.
- Conserver les variantes visuelles distinctes.
- Signaler les routes ambiguës.

### Acceptance
Chaque écran migrable est associé à une route cible ou explicitement marqué `BLOCKED/UNKNOWN`.
