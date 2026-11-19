# Definition of Done SIGASP

Une tâche n’est « Terminée » que si :
1. l’exigence et sa source sont identifiées ;
2. les critères d’acceptation sont démontrés ;
3. le code respecte les frontières NestJS et les invariants JavaScript/Knex/PostgreSQL ;
4. les migrations et données sont traitées sans risque non maîtrisé ;
5. les transactions, l’idempotence, l’audit, la concurrence et RLS sont testés selon le domaine ;
6. les permissions et scénarios négatifs sont couverts ;
7. tests et commandes sont exécutés et rapportés sans masquer les ignorés/échecs ;
8. OpenAPI, dictionnaire, ERD, ADR, backlog et docs concernés sont synchronisés ;
9. les revues QA/sécurité/architecture requises sont effectuées ;
10. les risques résiduels et limites sont acceptés explicitement.

La validation statique, un build ou des tests unitaires seuls ne certifient pas la production.
