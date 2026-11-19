# ADR-0003 — Knex autorité SQL

Statut : accepté. Knex gère pool, requêtes, transactions, migrations et seeds. Interdiction d'ajouter un ORM concurrent. SQL brut autorisé pour capacités PostgreSQL avancées, avec paramètres liés et revue sécurité.
