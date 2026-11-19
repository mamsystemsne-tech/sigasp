# Domaine Triangulation

Module NestJS réservé au domaine Triangulation.

À compléter à partir des règles et contrats source : contrôleurs, DTO/schémas Zod, services applicatifs, repositories Knex, événements, permissions, audit, tests unitaires et intégration PostgreSQL.

Invariants : transactions explicites (`trx`), tenant context dans la transaction, idempotence des commandes, audit métier et tests de concurrence si écriture de stock/finance/synchronisation.
