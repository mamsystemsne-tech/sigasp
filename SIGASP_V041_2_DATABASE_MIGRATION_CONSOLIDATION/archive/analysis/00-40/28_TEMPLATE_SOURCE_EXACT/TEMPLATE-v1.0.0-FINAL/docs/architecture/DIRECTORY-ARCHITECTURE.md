# Architecture documentaire et répertoires

```text
TEMPLATE/
├── AGENT.md
├── AGENTS.md
├── .github/
│   └── copilot-instructions.md
├── apps/
│   ├── web/
│   │   ├── app/             # routes Next.js
│   │   ├── components/      # UI/layout/features
│   │   ├── lib/             # utilitaires/navigation
│   │   ├── public/          # assets publics
│   │   ├── tests/           # tests frontend
│   │   └── docs/            # documentation locale web
│   └── api/
│       ├── src/
│       │   ├── database/
│       │   └── ...
│       ├── test/
│       └── docs/
├── packages/
│   └── config/
├── docs/
│   ├── architecture/
│   ├── codex-tasks/         # TASK-000 → TASK-050
│   ├── API-CONTRACTS.md
│   ├── ASSET-MANIFEST.json
│   ├── LEGACY-AUDIT.json
│   ├── ROUTE-MAP.json
│   ├── SOURCE-MANIFEST.json
│   └── MIGRATION-EXECUTION-PLAN.md
└── scripts/
    └── run-codex-migration.sh
```

## Règle documentaire

- Architecture : `docs/architecture/`.
- Exécution Codex : `docs/codex-tasks/`.
- Contrats API : `docs/API-CONTRACTS.md`.
- Inventaires : fichiers JSON sous `docs/`.
- Règles d'agent : `AGENT.md` / `AGENTS.md`.
- Instructions Copilot : `.github/copilot-instructions.md`.
