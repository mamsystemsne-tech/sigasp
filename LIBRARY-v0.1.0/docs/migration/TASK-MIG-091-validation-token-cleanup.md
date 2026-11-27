# MIG-091 - suppression des marqueurs de validation obsoletes

## Constat

Apres MIG-089, dix valeurs `validation` de la matrice contenaient encore un marqueur `tests/lint/build-pending` ancien alors que la preuve globale actuelle (suite web 174/174, ESLint, build 115 routes) figurait deja sur ces lignes. Cela rendait le statut contradictoire.

## Mise a jour

- Les dix marqueurs de verification automatises obsoletes sont remplaces par une mention de couverture par la preuve globale courante.
- Les attentes reelles de revue responsive, navigateur et de donnees/modeles restent presentes; aucun statut de route n'est releve.
- Sources Gull et code applicatif inchanges dans ce lot documentaire.

## Validation

- JSON valide; aucun des quatre marqueurs obsoletes ne subsiste.
- `node --test migration-dashboard.test.mjs`: PASS, 3/3, dont le test de tracabilite de chaque route source.
- `git diff --check`: PASS, avec avertissements de conversion LF/CRLF sur des fichiers suivis.
- Aucun lint/build relance: ce lot ne modifie pas le code applicatif; leurs preuves globales du 2026-11-03 restent celles de MIG-089.

## Statut

PARTIAL: coherence des preuves automatisees restauree; controles navigateur et fonctionnels propres a chaque route restent ouverts.
