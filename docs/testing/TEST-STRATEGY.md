# Stratégie de tests

- Unitaires : règles pures, services avec ports/repositories mockés, transitions workflow.
- Couverture unit-only : exécuter `npm run test:unit --workspace @sigasp/api -- --coverage`. Le rapport Vitest couvre `src/**/*.js`; aucun seuil d'acceptation n'est défini. Il ne remplace ni les intégrations PostgreSQL ni les tests E2E.
- Repository : PostgreSQL dédié, migrations appliquées, données isolées par test/tenant.
- Intégration : vraie instance PostgreSQL 16, RLS activée, rôle runtime non privilégié; vérifier aussi le refus d'écriture sur les catalogues globaux, l'état des migrations et l'audit.
- Le runner `test:integration` sérialise les fichiers (`--maxWorkers=1`) car leurs migrations partagent une même base PostgreSQL.
- Conteneur PostgreSQL : initialiser un volume jetable sous l'utilisateur `postgres` avec racine read-only, répertoires temporaires/socket en `tmpfs` et `no-new-privileges`; vérifier l'initialisation des rôles et `pg_isready`.
- RLS : découvrir toutes les tables avec `tenant_id` dans PostgreSQL et vérifier RLS forcée ainsi qu'une policy utilisant le contexte transaction-local `app.tenant_id`; conserver les scénarios d'isolation inter-tenant par domaine.
- Audit : tenter `UPDATE`, `DELETE` et `TRUNCATE` sous le rôle migrator afin de vérifier les triggers append-only, en plus des ACL runtime.
- Migration : base jetable, `migrate:latest` depuis l'image migration non-root, vérification catalogues, rollback contrôlé, réapplication; smoke test du healthcheck HTTP API dans un conteneur read-only connecté au même PostgreSQL.
- Sauvegarde/restauration : la CI et l'exercice local V28 vérifient un dump custom PostgreSQL restauré dans une base isolée, les migrations de durcissement, les policies RLS, les triggers d'audit et les ACL runtime; aucun des deux ne remplace un test de restauration d'une sauvegarde de production ni ne prouve chiffrement, rétention ou RPO/RTO.
- Transaction : rollback sur exception, commit nominal, propagation trx, contexte tenant transaction-local.
- Concurrence : deux clients concurrents sur même stock/commande/paiement; vérifier absence de double consommation.
- Stock : contrat OpenAPI des neuf opérations, corps, filtres paginés, formes réelles des réponses de commande/lecture, soldes localisés, paramètres UUID, erreurs et sécurité Bearer; PostgreSQL valide l'idempotence, le solde non négatif, l'audit et la RLS.
- Transferts : contrat OpenAPI des cinq opérations, contraintes des lignes, idempotence, filtre d'état, réponses avec sources/destinations et workflows liés, paramètres UUID, erreurs et sécurité Bearer; PostgreSQL valide l'atomicité, l'audit, les approbations et l'idempotence.
- Auth : génération OpenAPI des dix-neuf opérations, schémas de requête/réponse, sécurité des routes publiques/protégées, MFA/récupérations, clés API sans secret en lecture, erreurs 429 et paramètres UUID; les règles de token, RBAC, step-up et révocation restent couvertes par les tests HTTP/PostgreSQL dédiés.
- Workflow : affectation à un utilisateur actif autorisé, refus d'un autre approbateur, délégation avec échéance conservée, changement idempotent de délai, refus HTTP sans `workflow:read`, génération OpenAPI des huit opérations (schémas de requête/réponse, sécurité Bearer, paramètres UUID, échéance facultative/null, délégation stricte et plafond 100), liste limitée aux étapes courantes échues/non terminales et vide pour un autre tenant, audit et RLS sur PostgreSQL.
- Procurement : test du document OpenAPI généré pour les seize opérations, corps et filtres de listes Zod, pagination, chaînes décimales, réponses et sécurité Bearer; les invariants métier, l'idempotence, l'audit, RLS et la concurrence restent couverts par les tests PostgreSQL dédiés.
- Lots : test de génération OpenAPI pour création, liste, solde localisé et rappel; vérifier filtres/date, réponses `snake_case` des commandes et `camelCase` des lectures, erreurs et sécurité Bearer.
- Finance : test de génération OpenAPI pour les onze opérations, schémas de montants décimaux, lignes équilibrées, filtres paginés, contre-écriture et sécurité Bearer; les invariants comptables restent vérifiés par les tests PostgreSQL.
- Transferts inter-entrepôts : PostgreSQL doit vérifier l'appartenance source/destination aux entrepôts respectifs, le refus de mutation de l'entrepôt destination, l'équilibre des mouvements atomiques, l'idempotence, l'audit et la compatibilité de migration `down/up` sur base jetable.
- Offline : contrat OpenAPI des six opérations (appareils, synchronisation, outbox, acquittement), séquences contiguës, plafond de 100 commandes, résultats, erreurs et sécurité Bearer; PostgreSQL vérifie le rejeu idempotent après commit métier, l'ordre des séquences par appareil, le bail de reprise, la déduplication d'outbox et le refus des commandes sans permission de domaine.
- Health : contrat public `GET /health`, réponse 200 (disponibilité et uptime) et réponse 503 dégradée sans détails de connexion; le test OpenAPI cumulatif vérifie les 79 opérations HTTP.
- HTTP : Supertest sur Nest testing module, auth et permissions.
- Audit Transferts : PostgreSQL vérifie la corrélation `requestId` sur création/exécution/annulation, les transitions d'état, les deux directions de mouvement, la référence d'approbation Workflow et l'absence de doublons en cas de rejeu.
- Auth throttling : clés d'identité tenant/email normalisées et non réversibles; scénario HTTP PostgreSQL qui vérifie le refus 429 au seuil compte et que les autres routes/authentifications ne sont pas affectées par le limiteur spécialisé. Tests PostgreSQL du stockage partagé couvrant plusieurs instances, la concurrence atomique, l'expiration des blocages/fenêtres et le nettoyage borné.
- MFA Auth : vecteurs RFC 6238, chiffrement authentifié, code TOTP à usage unique, validation/login avec MFA, codes de secours consommés une fois, révocation des sessions à la désactivation, politique tenant par rôle et restriction des sessions à l'enrôlement jusqu'à confirmation; audit transactionnel et RLS sur PostgreSQL.
- Récupération Auth : émission `ORG_ADMIN` avec revalidation du mot de passe, jeton hashé à usage unique/expiration, refus du rejeu, révocation transactionnelle des sessions, audit, limite HTTP, RLS forcée et cycle `down/up` sur PostgreSQL jetable; vérifier que le MFA reste actif après le reset.
- Reset MFA opérateur : demande et approbation par deux administrateurs MFA distincts; step-up TOTP/code de secours à usage unique aux deux étapes, expiration, référence concordante, refus auto-approbation/rôles hors politique; reset, révocation sessions/clés et audit atomiques; vérifier RLS sur PostgreSQL.
- E2E cible (non exécutée) : parcours demande achat -> approbation -> réception ->
  stock -> facture -> rapprochement. L'intégration réception Procurement vers
  Stock/Lots reste bloquée en V23; aucun fichier E2E dédié n'existe dans
  `apps/api/test`.
- Offline, extension V27 à venir : tests de conflit de version par ressource,
  tombstone métier et réplication générique. Le socle livré teste séparément
  l'idempotence, l'ordre, les permissions, la révocation d'appareil et
  l'outbox; il ne teste pas ces extensions.

Ne pas déclarer un test PostgreSQL passé si `RUN_PG_INTEGRATION` n'est pas activé. SQLite ne remplace pas les tests PostgreSQL.
