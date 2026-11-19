# V042.2 — POSTGRESQL RUNTIME & SYSCOHADA

## Objectif

Valider réellement la couche PostgreSQL et les référentiels comptables avant les
tests métier AT01–AT12.

## Séquence

1. Préflight environnement.
2. Démarrage PostgreSQL.
3. Connexion via `DATABASE_URL`.
4. Audit du schéma.
5. Exécution/validation des migrations canoniques.
6. Contrôle d'intégrité des tables et contraintes.
7. Contrôle des référentiels SYSCOHADA révisé.
8. Contrôle des valeurs non officielles ou non répertoriées.
9. Génération des preuves.

## Statuts

- `PASS` : contrôle exécuté et conforme.
- `FAIL` : contrôle exécuté et non conforme.
- `BLOCKED` : exécution empêchée par une dépendance indisponible.
- `NOT_EXECUTED` : campagne non lancée.

## Important

Les scripts ne doivent pas inventer de données SYSCOHADA. Les comptes, classes,
libellés et règles doivent provenir des sources projet approuvées.

Les libellés non officiels et les comptes non référencés doivent être signalés et empêchent une
qualification finale si le référentiel correspondant est requis par le périmètre.
