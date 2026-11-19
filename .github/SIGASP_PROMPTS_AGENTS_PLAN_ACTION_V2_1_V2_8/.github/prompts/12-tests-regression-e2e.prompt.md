# Prompt — Campagne de tests de non-régression

À partir des exigences et contrats, construis une matrice de tests : happy path, validation, permissions, tenant A/B, idempotence, concurrence, transaction/rollback, erreurs DB, pagination, limites, audit, migration et compatibilité. Utilise PostgreSQL réel pour les propriétés PostgreSQL. Exécute les tests et restitue les résultats observés. Les tests filtrés/ignorés doivent être listés. Ne change pas les assertions métier sans justification et approbation.
