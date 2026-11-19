# SIGASP — règles obligatoires pour agents IA

## 1. Source de vérité et méthode
- Lire `docs/00-EXECUTIVE-STATUS.md`, `docs/architecture/TARGET-ARCHITECTURE.md`, les ADR, le dictionnaire, le backlog et les contrats concernés avant d’agir.
- Le dépôt et les tests exécutés priment sur les affirmations historiques d’un document. Signaler les contradictions ; ne pas les résoudre silencieusement.
- Ne jamais inventer une règle métier, une table, une route, un résultat de test ou une validation.
- Distinguer systématiquement : constat prouvé, hypothèse, décision proposée, décision approuvée, non vérifié.

## 2. Invariants techniques
- JavaScript uniquement côté serveur (`.js`, CommonJS) ; aucun TypeScript/TSX.
- NestJS pour HTTP/DI ; Knex est l’unique query builder et autorité de migrations ; PostgreSQL est la base de référence.
- Pas de Prisma, TypeORM, Sequelize ni SQLite pour valider RLS, JSONB, verrous ou contraintes PostgreSQL.
- Toute écriture métier multi-table utilise une transaction explicite `trx`, propagée jusqu’aux repositories.
- Toute opération tenant-scoped définit le contexte tenant sur la même connexion/transaction avant toute lecture/écriture.
- Pas de secret dans Git, images, logs, tests, fixtures ou seeds. Aucun secret de l’archive historique ne doit être réutilisé.
- Ne jamais réécrire une migration appliquée. Ajouter une migration forward-only ; `down` uniquement pour environnement jetable et selon stratégie documentée.
- SQL paramétré uniquement ; aucune concaténation de valeur utilisateur dans `knex.raw`.
- Montants en NUMERIC/decimal ; jamais de calcul monétaire en `Number` flottant sans stratégie décimale explicite.
- Dates stockées en `timestamptz` UTC ; fuseau métier explicite.

## 3. Invariants métier et sécurité
- Stock, transferts, achats, lots, finance et synchronisation : idempotence, audit, contrôle de concurrence et invariants documentés.
- RLS activée et forcée pour chaque table tenant-scoped ; tests positifs et négatifs entre tenants.
- RBAC vérifié côté serveur ; ne pas faire confiance à l’interface ou aux scopes fournis par le client.
- Audit append-only ; ne pas inscrire secrets, tokens ou données sensibles inutiles dans les journaux.
- Pas de stock négatif, journal déséquilibré, transition workflow non autorisée, double réception/paiement ou replay offline non idempotent.
- Les règles exactes doivent être prouvées par source, cahier des charges ou décision métier validée.

## 4. Avant toute modification
1. Résumer le besoin et les critères d’acceptation.
2. Cartographier fichiers, tables, routes, modules, permissions, événements et tests impactés.
3. Identifier dépendances inter-domaines et risques de migration/sécurité.
4. Proposer un plan minimal, ordonné, avec stratégie de rollback.
5. Attendre validation humaine si le modèle métier, les données ou une décision irréversible sont ambigus.

## 5. Après toute modification
- Exécuter les contrôles adaptés réellement disponibles : `npm run check:no-ts`, `npm run build`, tests unitaires, tests PostgreSQL ciblés, tests HTTP/E2E, audit sécurité.
- Indiquer commande, code retour, nombre passé/échoué/ignoré/bloqué et environnement utilisé.
- Ne jamais transformer un test ignoré ou bloqué en test réussi.
- Mettre à jour dictionnaire, ERD, OpenAPI, ADR, backlog, matrice de traçabilité et statut exécutif.
- Fournir liste des fichiers modifiés, décisions, risques résiduels et prochaine tâche.

## 6. Interdictions
- Pas de refonte globale non demandée ; pas de changement silencieux d’API ou de schéma.
- Pas de suppression de données, migrations, tests ou contrôles pour faire passer la CI.
- Pas de `--force`, reset ou migration destructive sans autorisation explicite et environnement identifié.
- Pas d’affirmation « production-ready », « certifié » ou « sécurisé » sans gate complet et preuves reproductibles.
