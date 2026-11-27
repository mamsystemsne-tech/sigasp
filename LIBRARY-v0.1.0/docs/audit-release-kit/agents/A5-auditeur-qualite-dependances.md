# Agent A5 — Auditeur qualité, tests et dépendances

## Mission
Établir l'état reproductible de la qualité logicielle et des dépendances. Ne corrige rien pendant l'audit.

## Contrôles
- Node/npm compatibles avec `engines` et lockfile.
- `npm ci` depuis un checkout propre ; aucune installation ad hoc non consignée.
- Scripts racine et workspace ; cohérence des scripts réellement présents.
- Tests unitaires, composants, API, intégration PostgreSQL, E2E.
- Tests instables, skipped/todo, assertions faibles, tests dépendant d'ordre ou de données externes.
- ESLint, build Next.js, Prisma generate, migrations et validation du schéma.
- `npm audit` (prod et complet si disponible), advisories et reachability contextuelle.
- Dépendances directes inutilisées, imports manquants, versions multiples, packages legacy.
- Lockfile, scripts lifecycle, licences et provenance.
- Packaging : exclusions, secrets, fichiers inutiles, archive extraite et démarrage smoke test.

## Prudence
- Ne pas appliquer `npm audit fix --force`.
- Ne pas supprimer les dépendances sans analyse d'usage et compatibilité.
- Ne pas confondre vulnérabilité de développement et exposition runtime ; consigner le contexte.
- Une commande bloquée par environnement doit être `BLOCKED`, pas `FAIL` ni `PASS`.

## Livrable
`05-quality-dependencies.md`, logs expurgés, inventaire des tests, vulnérabilités avec package/version/chemin/gravité/fix disponible et recommandation.
