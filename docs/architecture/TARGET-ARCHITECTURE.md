# Architecture cible

## Style
Monolithe modulaire NestJS. Les domaines partagent le runtime, mais gardent leurs frontières : controller -> application service -> repository -> Knex. Aucun domaine ne lit directement les tables d'un autre domaine sans contrat explicite.

## Flux
HTTP / Controller -> validation entrée -> use case/service -> transaction manager -> repository Knex -> PostgreSQL. Les événements métier sont publiés après commit via outbox (à implémenter avant activation des traitements asynchrones critiques).

## Modules transverses
Config, Database, Identity/Auth, Authorization/RBAC, Tenancy/RLS, Audit, Observability, Documents, Notifications, Integrations, Sync.

## Web et déploiement MVP
- Le workspace Next.js appelle l'API NestJS; il n'accède pas directement à PostgreSQL.
- Ports locaux : API `3000`, web `3001`, PostgreSQL `5432`; Playwright réserve `3100/3101`.
- `npm run dev` démarre les workspaces API et web; `npm run build` construit les deux.
- Compose publie les trois services sur `127.0.0.1`, avec images API/migration et web standalone non-root. `NEXT_PUBLIC_SIGASP_API_URL` est intégrée au build; elle doit pointer vers une origine accessible depuis le navigateur, et celle-ci doit figurer dans `CORS_ORIGINS`.
- Les migrations sont un job explicite exécutant uniquement l'historique Knex actif. Le démarrage applicatif ne lance pas de migration automatiquement et le volume PostgreSQL n'est pas renommé.
- Le CSS Gull est adapté sélectivement aux composants présents. Les plugins, polices distantes, feuilles de composants inutilisés et assets non référencés ne sont pas inclus.

## Règles
- Un seul propriétaire de migration : Knex.
- Les repositories acceptent `trx` en argument obligatoire pour les cas transactionnels.
- Ne pas conserver un objet Knex transaction après la fin de son callback.
- Pagination par curseur pour gros volumes; tri déterministe avec PK comme tie-breaker.
- Montants : NUMERIC/decimal et conversion contrôlée; jamais float JS pour calcul monétaire.
- Dates en `timestamptz` UTC; fuseau métier explicite dans les paramètres tenant.
- UUID pour identifiants métier distribués; clés de séquence uniquement pour journaux techniques si justifié.
