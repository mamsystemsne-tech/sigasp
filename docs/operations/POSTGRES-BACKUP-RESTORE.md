# Sauvegarde et restauration PostgreSQL

## Statut

La CI valide qu'un dump PostgreSQL au format custom peut être restauré dans
une base isolée après migrations et tests. Elle vérifie les migrations ACL,
les policies RLS et les triggers append-only, puis confirme que les ACL du
runtime sont conservées.

Ce contrôle ne constitue pas une sauvegarde de production. Aucun ordonnanceur,
stockage externe chiffré, plan de rétention, objectif RPO/RTO ou alerte de
sauvegarde n'est configuré par ce dépôt.

## Exigences avant production

- Définir un propriétaire opérationnel, la fréquence, les objectifs RPO/RTO,
  la rétention et les critères d'alerte.
- Utiliser un service de sauvegarde PostgreSQL ou `pg_dump` avec un compte
  dédié et les droits nécessaires pour capturer toutes les lignes malgré RLS.
- Chiffrer les sauvegardes au repos et en transit, les stocker hors de
  l'environnement primaire et limiter leur accès. Ne jamais déposer de dump
  dans Git, les journaux ou un stockage non approuvé.
- Fournir les secrets depuis le gestionnaire de secrets ou un fichier de
  mots de passe protégé; ne pas les mettre dans les arguments de commande.
- Répéter une restauration sur une base isolée avec la même version majeure
  de PostgreSQL, les extensions et les rôles nécessaires. Mesurer le RTO et
  vérifier les données, migrations, ACL, RLS, policies, triggers et santé
  applicative avant d'approuver la procédure.

## Exemple de restauration contrôlée

Restaurer dans une base neuve réservée à l'exercice; provisionner au préalable
les rôles et extensions requis. Ne pas utiliser `--clean` sur une base
existante et ne pas rejouer de migrations historiques sur les données
restaurées.

```sh
pg_dump --host "$PGHOST" --port "$PGPORT" --username "$PGUSER" \
  --dbname "$PGDATABASE" --format=custom --file "$BACKUP_FILE"

createdb --host "$PGHOST" --port "$PGPORT" --username "$PGUSER" "$RESTORE_DATABASE"

pg_restore --host "$PGHOST" --port "$PGPORT" --username "$PGUSER" \
  --dbname "$RESTORE_DATABASE" --exit-on-error "$BACKUP_FILE"
```

Le compte de restauration doit pouvoir recréer les objets et appliquer leurs
ACL. Ne pas ignorer les erreurs de `pg_restore`. Avant toute bascule,
confirmer notamment que les objets tenant-scoped ont RLS forcée et une policy
liée à `app.tenant_id`, que les restrictions runtime et les triggers d'audit
sont présents, et que les tests fonctionnels réussissent avec le rôle runtime.

## Validation automatisée

Le workflow CI réalise un dump custom de la base de test après migrations et
tests PostgreSQL, restaure dans `sigasp_restore`, puis vérifie la présence des
migrations de durcissement, des policies RLS et des triggers d'audit. Il teste
également l'accès tenant autorisé et les refus runtime de lecture de
`knex_migrations` et de mutation du catalogue tenant. Le dump temporaire est
supprimé à la fin du job.

Cette validation démontre la restaurabilité du schéma et des ACL en CI; elle
ne prouve ni la rétention, ni le chiffrement, ni la récupération d'une base
de production.

## Exercice local V28

Le 18 novembre 2026, un contrôle supplémentaire a été exécuté sur le service
PostgreSQL 16 épinglé par Compose, avec un volume jetable :

- les 23 migrations Knex actives ont été appliquées;
- un dump custom a été restauré dans une base isolée avec `pg_restore
  --no-owner --exit-on-error`;
- les deux migrations de durcissement, les 43 policies de schéma et les deux
  triggers append-only d'audit ont été retrouvés après restauration;
- le rôle runtime a pu interroger le catalogue tenant, mais a été refusé sur
  `knex_migrations` et sur une mutation de `tenants`.

Le conteneur et le volume de l'exercice ont été supprimés. Ce résultat valide
le cycle sur une base vierge jetable uniquement; il ne teste pas une sauvegarde
de production, son chiffrement, sa rétention, ni un objectif RPO/RTO.

Le 25 novembre 2026, le cycle a été répété sur la base du projet Compose
isolé `sigasp-mvp-local`, restaurée sous un nom temporaire dans la même
instance PostgreSQL 16. Les 24 migrations, les 43 tables tenant-scoped avec
RLS forcée et les deux triggers append-only d'audit étaient présents après
restauration. Le rôle runtime pouvait lire `tenants`, mais ne pouvait ni lire
`knex_migrations` ni mettre à jour le catalogue. La base de restauration et
le dump custom dans le `tmpfs` ont été supprimés après vérification; le volume
applicatif et l'ancien volume préexistant sont restés intacts. Cet exercice
local ne constitue toujours pas une sauvegarde hors hôte, chiffrée, rétentée,
ni une restauration de production; RPO/RTO restent non définis.
