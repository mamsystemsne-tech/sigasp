# Release Candidate Status

## Statut documentaire
RC-CANDIDATE

## Conditions de passage RC → RELEASE
- migrations exécutées depuis une base vide ;
- tests unitaires exécutés ;
- tests PostgreSQL exécutés ;
- AT01–AT12 exécutés ;
- rollback vérifié ;
- concurrence vérifiée ;
- dépendances auditées ;
- sécurité configurée ;
- mapping comptable validé ;
- validation métier signée.

## Règle
Aucun élément non exécuté ne doit être déclaré PASS.
Utiliser PASS / FAIL / BLOCKED / NOT-RUN.
