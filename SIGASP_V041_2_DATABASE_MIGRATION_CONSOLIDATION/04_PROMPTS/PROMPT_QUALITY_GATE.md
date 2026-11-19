# Prompt Quality Gate

Exécute la qualification SIGASP dans l'ordre :
Build → DB → Migrations → Seeds → Tests → AT01–AT12 → Rollback → Concurrence.

Pour chaque étape :
- commande ;
- résultat ;
- log ;
- statut PASS/FAIL/BLOCKED/NOT-RUN ;
- correction si FAIL.

Termine par GO / NO-GO.
