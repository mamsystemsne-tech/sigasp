# TASK-049 — Release candidate

## Prompt Codex

Prépare une release candidate.

### Validation
```bash
git status --short
git diff --check
npm run lint
npm run test
npm run build
npx playwright test
```

Vérifie :
- aucun secret
- aucun fichier temporaire
- aucun artefact de migration inutile
- documentation à jour

Ne crée pas de tag ou commit sans instruction explicite si le workflow Git du projet ne l'autorise pas.
