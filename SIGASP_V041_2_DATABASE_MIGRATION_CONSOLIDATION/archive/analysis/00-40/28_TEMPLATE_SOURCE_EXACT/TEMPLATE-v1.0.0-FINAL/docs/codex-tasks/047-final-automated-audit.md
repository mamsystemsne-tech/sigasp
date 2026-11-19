# TASK-047 — Audit automatisé final

## Prompt Codex

Exécute :
```bash
git status --short
git diff --stat
git diff --check
npm run lint
npm run test
npm run build
npx playwright test
```

Puis :
```bash
rg "TODO|FIXME|HACK" apps/ docs/
rg "console\.log" apps/
rg "authenticated\s*=\s*true" .
rg "test@example.com|1234" .
rg "@angular|angular|jquery|bootstrap|ngx-" .
```

Analyse chaque résultat.

### Acceptance
Toutes les validations pertinentes passent et les occurrences restantes sont justifiées.
