# SIGASP — règles pour agents IA et développeurs

## Invariants non négociables
1. JavaScript uniquement côté serveur (`.js`, CommonJS); aucun TypeScript/TSX.
2. NestJS est le framework HTTP et d'injection. Knex est l'unique query builder et autorité de migrations. Ne pas introduire Prisma/TypeORM/Sequelize.
3. PostgreSQL est la base de référence. Pas de SQLite pour valider RLS, JSONB, contraintes ou verrous PostgreSQL.
4. Toute écriture métier multi-table doit recevoir et propager explicitement `trx`; aucune opération critique hors transaction.
5. Toute requête tenant-scoped doit appliquer le contexte tenant sur la même transaction/connexion avant lecture/écriture.
6. Pas de secret dans Git, image, logs, tests ou seeds. Refuser les valeurs `CHANGE_ME` en production.
7. Ne jamais modifier/supprimer une migration déjà appliquée. Toute correction est une nouvelle migration forward-only, sauf environnement jetable.
8. Pas de faux succès : distinguer tests exécutés, tests ignorés, tests bloqués et validations statiques.
9. Pas de `knex.raw` avec concaténation de valeurs utilisateur; paramètres liés obligatoires.
10. Stock, transferts, achats, lots, finance et sync : idempotence, audit, concurrence et invariants documentés et testés.

## Avant toute modification
- Lire `docs/00-EXECUTIVE-STATUS.md`, ADR, dictionnaire et backlog.
- Identifier domaine, tables, migration, contrats HTTP et tests affectés.
- Préparer plan + risques + rollback.

## Après modification
- `npm run check:no-ts`
- `npm run build`
- tests unitaires puis intégration PostgreSQL
- migration `up` et `down` uniquement en base de test jetable
- actualiser dictionnaire, ERD, API et traceabilité.
