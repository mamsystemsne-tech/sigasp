# Qualification Runbook

Ordre recommandé :
1. npm ci
2. npm run build
3. base PostgreSQL vide
4. npm run migrate
5. npm run seed
6. npm test
7. integration tests
8. AT01–AT12
9. rollback
10. concurrence
11. archiver preuves

Chaque étape doit produire un résultat horodaté.
