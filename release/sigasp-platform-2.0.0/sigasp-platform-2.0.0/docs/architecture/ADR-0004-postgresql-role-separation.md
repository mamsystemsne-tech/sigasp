# ADR-0004 — Séparation des rôles PostgreSQL

Statut : accepté; provisionnement des volumes neufs implémenté, transition des volumes existants à réaliser par étapes.

## Contexte

Compose utilise aujourd'hui `DATABASE_USER` comme `POSTGRES_USER` du conteneur PostgreSQL et comme compte de l'API. Sur un volume neuf, l'image officielle PostgreSQL crée ce compte comme rôle d'initialisation, généralement superutilisateur. L'API peut alors contourner les politiques RLS. Les scripts `docker-entrypoint-initdb.d` ne sont exécutés qu'à la création d'un volume vide; changer Compose ne corrige donc pas un volume déjà initialisé.

La migration initiale crée les tables `users` et `audit_logs` avec RLS forcée. Les migrations Knex et l'API partagent actuellement la même connexion. Les sources historiques contiennent des exemples de restriction du rôle applicatif, mais elles ne sont pas exécutables et ne constituent pas une migration cible.

## Décision

La cible distingue trois rôles et leurs secrets :

- **bootstrap/admin** : identifiant réservé à l'initialisation et à l'administration PostgreSQL; jamais transmis à l'API;
- **migrator/owner** : connexion réservée au job de migration; propriétaire des objets qu'il crée et seul rôle applicatif autorisé à modifier le schéma;
- **runtime** : connexion de l'API sans `SUPERUSER`, `CREATEDB`, `CREATEROLE` ni `BYPASSRLS`, avec `CONNECT`, `USAGE` et les seuls droits de lecture/écriture nécessaires.

Les privilèges par défaut sont définis pour les objets futurs créés par le migrator. Le rôle runtime ne reçoit pas de droit DDL. Les politiques RLS restent la barrière d'isolation tenant; le rôle runtime ne doit jamais en être propriétaire ni pouvoir les contourner.

## Transition et garde-fous

1. Sur un volume neuf, initialiser les rôles depuis des secrets fournis à l'exécution; aucun mot de passe en clair dans Git ou dans une image.
2. Configurer séparément les connexions runtime et migrator dans l'API/Knex CLI et CI. Ne pas réutiliser le secret bootstrap dans ces processus.
3. Tester les migrations, permissions, accès sélectifs et refus RLS sur une base PostgreSQL jetable avant de changer l'environnement partagé.
4. Pour un volume déjà initialisé, inventorier les rôles, propriétaires, privilèges et migrations appliquées. Préparer une opération de transition explicite avec sauvegarde et procédure de retour; les scripts d'initialisation Docker ne suffisent pas.
5. Vérifier que les seeds de développement utilisent le rôle migrator et restent interdits en production.

La checklist d'inventaire et la procédure prudente pour les volumes existants
sont décrites dans [POSTGRES-ROLE-TRANSITION](../operations/POSTGRES-ROLE-TRANSITION.md).

## Mise en œuvre dans le dépôt

Compose initialise `pgcrypto` puis les rôles sur un volume neuf via `scripts/postgres/10-create-application-roles.sh` et `create-application-roles.sql`. L'API utilise le rôle runtime; `knexfile.js` et le service Compose `migrate` utilisent le migrator. La migration `202611140009_restrict_runtime_catalog_privileges.js` retire au runtime l'écriture sur les catalogues tenants/RBAC, l'audit et l'état des migrations. CI crée les mêmes rôles et vérifie leurs attributs et privilèges. Le rôle bootstrap n'est transmis ni à l'API ni à Knex. La transition d'un volume persistant reste à exécuter pour chaque environnement après répétition sur un clone.

## Conséquences

- Les secrets et variables de connexion devront distinguer runtime et migration.
- L'initialisation d'un volume neuf et CI devront créer les rôles et accorder les privilèges dans le bon ordre.
- Les tests PostgreSQL devront prouver que runtime ne peut ni créer/modifier le schéma ni contourner RLS.
- Aucun rôle ou privilège n'est changé sur l'instance persistante par la mise en œuvre Compose. Le déploiement de ces changements sur un volume existant reste bloqué jusqu'à l'inventaire de cette instance et une validation PostgreSQL jetable.

## Retour arrière

Le retour arrière d'une mise en œuvre se fait par configuration des connexions vers les rôles précédents après restauration des privilèges nécessaires. Ne pas supprimer de rôle ou de migration déjà appliquée pendant un rollback applicatif; toute correction de schéma est forward-only.
