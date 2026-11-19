# TASK-004 — Audit legacy

## Prompt Codex

Analyse les mécanismes legacy avant toute conversion.

### Rechercher
```bash
rg "@angular|angular|jquery|bootstrap|ngx-|rxjs" .migration/source
find .migration/source -type f \( -name "*.js" -o -name "*.ts" \) -print
```

Classe chaque élément :
```text
REUSE
REBUILD
REPLACE
REMOVE
```

Analyse :
- composants
- directives
- pipes
- services
- guards
- interceptors
- styles
- plugins
- dépendances

### Créer
```text
docs/LEGACY-AUDIT.json
```

### Contraintes
Ne fais pas de traduction mécanique Angular → React.

### Acceptance
Chaque dépendance legacy importante possède une stratégie explicite.
