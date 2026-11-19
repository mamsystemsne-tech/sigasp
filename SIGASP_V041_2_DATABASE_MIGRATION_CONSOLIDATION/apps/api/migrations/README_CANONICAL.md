# Migrations canoniques SIGASP V041.2

La migration `000_canonical_baseline.js` crée les schémas canoniques.
Les anciennes migrations ont été déplacées sous `archive/historical/V041_legacy_migrations/`.

## Suite obligatoire
Le portage complet du DDL de `10_SQL/` doit être réalisé migration par migration, sans perte de :
- schémas
- contraintes
- clés étrangères
- index
- checks
- triggers
- règles d'intégrité.

Ne pas supprimer les anciennes migrations historiques : elles servent à la traçabilité.
