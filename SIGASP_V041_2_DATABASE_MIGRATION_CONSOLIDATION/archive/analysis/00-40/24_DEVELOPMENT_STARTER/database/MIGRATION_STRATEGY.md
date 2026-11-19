# Stratégie de migrations

Les migrations de `20_DATABASE_MIGRATIONS/` constituent la référence.

Recommandation :
- outil de migration versionné ;
- migration automatique uniquement dans les environnements contrôlés ;
- sauvegarde avant migration critique ;
- rollback documenté ;
- validation sur base de test avant promotion.
