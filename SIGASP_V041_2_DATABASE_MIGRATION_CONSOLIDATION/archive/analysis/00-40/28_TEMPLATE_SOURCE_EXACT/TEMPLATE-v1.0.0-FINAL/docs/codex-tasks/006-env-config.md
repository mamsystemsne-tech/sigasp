# TASK-006 — Configuration environnement

## Prompt Codex

Mets en place une configuration d'environnement sûre.

### Créer
```text
.env.example
```

Documente les variables nécessaires sans secrets réels.

Recherche les valeurs hardcodées :
```bash
rg "DATABASE_URL|API_KEY|SECRET|JWT|PASSWORD|TOKEN" apps/
```

### Contraintes
- Aucun secret réel dans Git.
- Les variables publiques frontend doivent être explicitement préfixées selon la convention Next.js.
- Centralise la configuration backend.

### Acceptance
La configuration de développement est reproductible à partir de `.env.example`.
