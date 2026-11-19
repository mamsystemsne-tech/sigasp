# Architecture cible

## Style
Monolithe modulaire NestJS. Les domaines partagent le runtime, mais gardent leurs frontières : controller -> application service -> repository -> Knex. Aucun domaine ne lit directement les tables d'un autre domaine sans contrat explicite.

## Flux
HTTP / Controller -> validation entrée -> use case/service -> transaction manager -> repository Knex -> PostgreSQL. Les événements métier sont publiés après commit via outbox (à implémenter avant activation des traitements asynchrones critiques).

## Modules transverses
Config, Database, Identity/Auth, Authorization/RBAC, Tenancy/RLS, Audit, Observability, Documents, Notifications, Integrations, Sync.

## Règles
- Un seul propriétaire de migration : Knex.
- Les repositories acceptent `trx` en argument obligatoire pour les cas transactionnels.
- Ne pas conserver un objet Knex transaction après la fin de son callback.
- Pagination par curseur pour gros volumes; tri déterministe avec PK comme tie-breaker.
- Montants : NUMERIC/decimal et conversion contrôlée; jamais float JS pour calcul monétaire.
- Dates en `timestamptz` UTC; fuseau métier explicite dans les paramètres tenant.
- UUID pour identifiants métier distribués; clés de séquence uniquement pour journaux techniques si justifié.
