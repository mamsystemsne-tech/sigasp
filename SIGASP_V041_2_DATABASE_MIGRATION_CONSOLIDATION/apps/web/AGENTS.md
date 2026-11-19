<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## V041.10 / V042 — Organisation et exécution

- Ne pas remettre les dossiers historiques 00–40 à la racine du socle courant.
- Utiliser `archive/analysis/00-40/` pour l'historique d'analyse/version.
- V042 est la phase d'exécution et de collecte de preuves.
- Ne jamais transformer `NOT_EXECUTED` ou `BLOCKED` en `PASS`.
- Toute validation dynamique doit produire une preuve sous `reports/v042/`.
- Préserver l'alignement README / START_HERE / RELEASE_STATUS / docs/v042 / tests/v042.
- Ne pas committer secrets, `.env` ou logs contenant des données sensibles.

## V042.1 — Runtime Validation

- Exécuter les validations réelles avant de déclarer PASS.
- Utiliser `BLOCKED` lorsqu'une dépendance runtime manque.
- Ne jamais écrire de faux résultats dans `reports/v042/`.
- Ne jamais committer `DATABASE_URL`, `.env`, mots de passe ou secrets.
- Conserver les preuves d'exécution avec horodatage.

## V042.2 — PostgreSQL / SYSCOHADA

- Exécuter les contrôles PostgreSQL dans un environnement réel.
- Ne jamais fabriquer de comptes ou de référentiels SYSCOHADA.
- Signaler les placeholders et valeurs `TO_VALIDATE`.
- Conserver les preuves sous `reports/v042/`.
- Ne jamais déclarer PASS sans preuve.

## V042.3 — API Runtime / Contract

- Le préfixe canonique est `/api/v1`.
- Vérifier health/readiness en runtime.
- Vérifier authentification et RBAC par rôle.
- Ne jamais considérer un scan statique comme preuve runtime.
- Conserver les preuves sous `reports/v042/`.

## V042.4 — AT01–AT12

- Exécuter les scénarios dans l'ordre métier défini.
- Utiliser uniquement les routes/payloads réellement présents dans le contrat.
- Chaque PASS doit avoir une preuve runtime.
- Les scénarios non exécutables restent BLOCKED ou NOT_EXECUTED.
- Préserver la traçabilité et les résultats sous `reports/v042/`.
