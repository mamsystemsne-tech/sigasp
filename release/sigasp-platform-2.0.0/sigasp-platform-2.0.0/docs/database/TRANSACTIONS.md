# Transactions et requêtes

## Contrat
`TransactionService.run(async trx => ...)` ou `runForTenant(tenantId, async trx => ...)`. Passer `trx` explicitement à chaque repository appelé. Toute erreur doit remonter pour déclencher rollback; ne pas absorber une exception dans le callback.

## Tenant/RLS
`set_config('app.tenant_id', tenantId, true)` est transaction-local. La configuration et les requêtes doivent utiliser le même `trx`. Une requête tenant-scoped hors transaction est interdite. Le rôle applicatif ne doit pas être superuser, propriétaire des tables ni `BYPASSRLS`. Vérifier `FORCE ROW LEVEL SECURITY` et tester avec le rôle runtime réel.

## Concurrence
- Stock : `SELECT ... FOR UPDATE` ou mise à jour atomique avec condition de quantité; jamais read-modify-write non verrouillé.
- Idempotence : clé unique tenant + opération + idempotency_key.
- Transferts : réservation/décrément/incrément atomiques selon états; jamais stock négatif hors règle explicite.
- Procurement : sérialiser attribution, réceptions et factures par commande/lignes verrouillées; comparer les quantités décimales sans flottant, valider les lignes/totaux en PostgreSQL et traiter les écarts uniquement via Workflow.
- Workflow : verrouiller l'instance avant affectation, délégation ou transition; enregistrer l'événement et l'audit avec la même transaction tenant-local; chaque affectation/échéance est limitée à l'état/version courant; détecter les retards par lecture tenant-scoped sans mutation.
- Finance : écritures équilibrées, montants NUMERIC, invariants contrôlés avant commit.
- Offline : réserver les séquences par appareil sous verrou, traiter les commandes une par une avec leurs clés métier stables, puis persister résultat/outbox/audit ensemble; une reprise après bail rejoue une commande idempotente. Les conflits de séquence/idempotence sont explicites; les conflits de versions métier restent hors périmètre.

## Requêtes
Builder Knex pour valeurs; identifiants dynamiques via `knex.ref`/`??` et whitelist. Jamais interpoler input utilisateur. Limiter page size, sélectionner colonnes nécessaires, indexer filtres et ordres observés.
