# Procédure — transition d'un volume PostgreSQL existant

## Statut et périmètre

Cette procédure encadre l'inventaire et la préparation d'une transition vers
les rôles `bootstrap`, `migrator` et `runtime`. Elle ne signifie pas qu'un
volume persistant a été migré. La bascule doit être répétée et approuvée pour
chaque environnement; ne jamais l'improviser sur la base de production.

La cible est constituée uniquement par les migrations de
`apps/api/src/database/migrations`. Les migrations historiques archivées ne
doivent jamais être exécutées.

## Préconditions

- Fenêtre de maintenance approuvée et propriétaires applicatifs identifiés.
- Secrets bootstrap, migrator et runtime disponibles via le gestionnaire de
  secrets; ils sont distincts et ne sont pas copiés dans un terminal partagé,
  une commande journalisée ou un ticket.
- Sauvegarde chiffrée, test de restauration réussi sur une base isolée et
  procédure de retour décidée avant la bascule. Voir la procédure de
  [sauvegarde et restauration](POSTGRES-BACKUP-RESTORE.md); le test CI ne
  remplace pas un exercice depuis la sauvegarde de l'environnement cible.
- Clone isolé du volume avec même version PostgreSQL, mêmes migrations et
  mêmes extensions que la cible.
- L'image Compose PostgreSQL est épinglée et démarre explicitement sous
  l'utilisateur OS `postgres`, sans rootfs inscriptible. Sur le clone,
  confirmer que le volume `PGDATA` est inscriptible et appartient à l'UID/GID
  `postgres` de l'image épinglée; ne pas lancer de `chown` sur le volume
  persistant de production sans répétition et approbation dédiées.
- Procédure testée sur ce clone, y compris les migrations et tests PostgreSQL
  exécutés avec le vrai rôle runtime restreint.

Si une précondition manque, arrêter la transition.

## 1. Inventorier en lecture seule

Se connecter avec le rôle d'administration de la base et conserver les
résultats dans le dossier de changement protégé. Ne pas exporter de secrets.

```sql
SELECT current_database(), current_user, version();

SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolinherit,
       rolreplication, rolbypassrls
FROM pg_roles
WHERE rolname IN ('sigasp_bootstrap', 'sigasp_migrator', 'sigasp_app')
ORDER BY rolname;

SELECT name, batch, migration_time
FROM knex_migrations
ORDER BY id;

SELECT n.nspname AS schema_name, c.relname AS object_name, c.relkind,
       pg_get_userbyid(c.relowner) AS owner,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p', 'S', 'v', 'm', 'f')
ORDER BY c.relkind, c.relname;

SELECT grantee, table_name, privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'public'
  AND grantee IN ('sigasp_bootstrap', 'sigasp_migrator', 'sigasp_app')
ORDER BY grantee, table_name, privilege_type;
```

Les noms ci-dessus sont les valeurs par défaut de développement; remplacer
les filtres par les noms réellement configurés. Comparer les propriétaires,
droits, policies RLS, fonctions, triggers, séquences, extensions et état des
migrations avec le clone validé. Toute différence non expliquée bloque la
bascule.

Vérifier également l'utilisateur système et les droits du volume sur le
conteneur cloné :

```sh
docker exec "$DB_CONTAINER" id
docker exec "$DB_CONTAINER" sh -c 'stat -c "%u:%g %n" "$PGDATA"'
```

Le résultat doit correspondre à l'utilisateur `postgres` de l'image épinglée.
La racine du conteneur étant read-only, le répertoire de données doit être le
volume persistant monté en écriture; les sockets et fichiers temporaires
utilisent des `tmpfs`.

## 2. Provisionner et transférer les droits sur le clone

Le script `scripts/postgres/10-create-application-roles.sh` est exécuté par
PostgreSQL uniquement lors de l'initialisation d'un volume neuf. Le fichier
`create-application-roles.sql` contient des `CREATE ROLE` et ne peut pas être
relancé tel quel si ces rôles existent déjà.

Sur le clone, préparer un script de changement relu qui :

1. crée ou ajuste les rôles sans privilèges superutilisateur, `CREATEDB`,
   `CREATEROLE`, `REPLICATION` ou `BYPASSRLS`;
2. laisse au migrator uniquement les droits DDL requis pour les migrations;
3. transfère les seuls objets SIGASP validés au migrator, après vérification
   de chaque propriétaire;
4. accorde au runtime les droits de tables et séquences réellement nécessaires,
   puis applique les restrictions de
   `202611140009_restrict_runtime_catalog_privileges.js`;
5. vérifie que le runtime n'est propriétaire d'aucune table/policy et ne peut
   ni modifier les catalogues tenants/RBAC, ni accéder à l'état des migrations,
   ni modifier/supprimer les événements d'audit.

Ne pas exécuter `REASSIGN OWNED` ou `DROP OWNED` sans preuve que tous les objets
concernés appartiennent exclusivement à SIGASP. Ne pas retirer l'ancien rôle
tant que l'inventaire des dépendances et la restauration n'ont pas été validés.

## 3. Répéter migrations et tests

Depuis le clone uniquement :

1. configurer séparément `DATABASE_USER`/`DATABASE_PASSWORD` et
   `MIGRATION_DATABASE_USER`/`MIGRATION_DATABASE_PASSWORD`;
2. exécuter `npm run db:migrate` avec le rôle migrator;
3. exécuter `npm run test:integration` avec
   `RUN_PG_INTEGRATION=true` et le rôle runtime;
4. vérifier les refus de DDL, de mutation des catalogues et de l'audit, les
   accès Auth normaux, l'isolation tenant/RLS et les logs sans secret;
5. confirmer que le bootstrap admin et l'API fonctionnent avec les rôles
   séparés.

Ne pas exécuter les migrations historiques ni les seeds de développement en
production. Un échec de migration ou une différence de privilège arrête la
répétition; corriger sur une nouvelle copie du clone et recommencer.

## 4. Bascule et retour arrière

Après approbation des résultats, appliquer le script exact testé, basculer les
variables runtime/migrator, redémarrer l'API et vérifier santé, login,
permissions et opérations tenant-scoped. Conserver l'ancien accès
d'administration hors de l'API jusqu'à la fin de la période de surveillance.

Le rollback ne consiste pas à rejouer les anciennes migrations ni à supprimer
les nouveaux rôles. Pour un incident de données ou de propriétaire, restaurer
la sauvegarde vérifiée vers un environnement isolé puis suivre le plan de
retour approuvé. La migration `down` rétablit les droits larges antérieurs et
ne doit être utilisée que sur une base jetable pendant les tests.

## État de validation

La migration ACL et ses tests `up/down/up` ont été validés sur un PostgreSQL
jetable. Cette validation ne couvre pas la transition d'un volume persistant
existant; aucun volume de production n'a été modifié.
