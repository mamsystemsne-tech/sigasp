# Statut exécutif — SIGASP V2

## Décision
Reconstruction indépendante de l'API source Fastify vers NestJS, en JavaScript CommonJS. Knex/PostgreSQL sont l'unique couche de persistance. Les huit domaines demandés restent le périmètre fonctionnel de référence.

**Gate de certification V2.8 : NO-GO.** Les contrôles locaux réussis ne prouvent pas la préparation production; CI distante, scan courant des images, restauration de sauvegarde production, objectifs RPO/RTO et arbitrages métier restent non vérifiés ou non approuvés. Voir le [rapport V2.8](roadmap/V28-CERTIFICATION-REPORT.md).

## Livré dans cette version
- Monorepo npm workspaces et conventions JavaScript.
- API NestJS : bootstrap, module racine, Swagger, santé.
- Provider Knex global, healthcheck DB, service de transaction explicite et transaction tenant-scoped.
- Migration initiale tenant/users/audit avec RLS et seed dev protégé.
- Premier incrément Stock : catalogue minimal par tenant, mouvements append-only, idempotence, verrouillage concurrent du produit et refus des sorties négatives.
- Second incrément Stock : lectures paginées/filtrables du catalogue et du registre, totaux cohérents via snapshot PostgreSQL `REPEATABLE READ`.
- Troisième incrément Stock : entrepôts et emplacements tenant-scoped, RLS forcée, soldes localisés et compatibilité avec les écritures historiques non localisées.
- Transferts internes inter-emplacements et inter-entrepôts immédiats : idempotence, lignes immuables, destination immuable, FK composites distinctes source/destination, RBAC, audit du cycle de vie corrélé par `requestId` et mouvements atomiques sous PostgreSQL; pas de stock en transit/réception différée.
- Workflow : définitions immuables, transitions permissionnées, séparation des tâches, affectations/délégations nominatives auditées, échéances explicites optionnelles et détection tenant-scoped des retards; approbation facultative des transferts.
- Procurement : fournisseurs, demandes, offres et attribution atomique; commandes générées depuis l'offre, réceptions partielles, factures rapprochées et exceptions bloquées jusqu'à approbation Workflow. RLS, audit, idempotence, verrous PostgreSQL, routes et RBAC testés.
- Lots : suivi produit/expiration, lots tenant-scoped et idempotents, rappels irréversibles, soldes par lot et transferts ventilés; RLS, audit et gardes PostgreSQL testés.
- Finance initial : plan comptable immuable, budgets plafonnés par compte de charge/période, journaux double-entry équilibrés, paiements entrants/sortants et annulation par contre-écriture; idempotence, RLS, audit, concurrence PostgreSQL et RBAC testés.
- Offline initial : appareils révocables, inbox/outbox tenant-scoped et séquencée; commandes append-only Stock/Procurement/Finance avec permission métier, hash stable, reprise idempotente et RBAC HTTP.
- Audit append-only : ACL runtime et triggers PostgreSQL protègent `audit_logs` contre `UPDATE`, `DELETE` et `TRUNCATE`, y compris par le rôle migrator.
- RLS : test PostgreSQL transversal qui détecte toute table avec `tenant_id` sans RLS forcée ou sans policy vérifiant `app.tenant_id`.
- Authentification : mots de passe scrypt, access token JWT HS256 à durée courte vérifié avec la session en base, refresh token rotatif conservé sous forme de hash, révocation/logout, commande de bootstrap initial tenant et limite de login dédiée par IP et identité tenant/email.
- Récupération de mot de passe administrée : émission `ORG_ADMIN` après revalidation du mot de passe, token aléatoire hashé à usage unique et à durée courte, endpoint public limité, révocation transactionnelle des sessions et audit; remise hors bande manuelle, sans contournement du MFA.
- Récupération opérateur d'un facteur MFA : demande à durée courte puis approbation par un second `ORG_ADMIN` MFA distinct, mot de passe et step-up MFA à usage unique aux deux étapes, référence concordante, reset transactionnel, révocation sessions/clés et audit; la cible doit se ré-enrôler.
- Clés API tenant-scoped : bearer secret révélé une fois et stocké sous forme de hash, scopes bornés/intersectés avec le RBAC courant, expiration, révocation, step-up mot de passe/MFA, audit et invalidation après récupération Auth.
- RBAC tenant-scoped : rôles `ORG_ADMIN`, `STOCK_MANAGER`, `STOCK_VIEWER`, `WORKFLOW_MANAGER`, `PROCUREMENT_MANAGER`, `FINANCE_MANAGER`, `FINANCE_VIEWER`; guards globaux et contrôleurs Auth/Stock/Transferts/Workflow/Procurement/Lots/Finance/Offline protégés par permission.
- Modules de domaine enregistrés : Stock, Transferts, Workflow, Procurement, Lots, Finance, Triangulation, Offline.
- Docker Compose PostgreSQL/API, tests unitaires du socle, test PostgreSQL conditionnel.
- Garde-fous de configuration production : secrets runtime/migrator/JWT robustes et distincts, placeholders refusés; l'initialisation des nouveaux volumes vérifie les secrets des rôles DB.
- Migrations PostgreSQL : les catalogues tenants/RBAC sont en lecture seule pour runtime, l'état des migrations lui est inaccessible et l'audit ne peut être modifié/supprimé par runtime.
- Dossier de conception, inventaire source, cartographie migrations, risques, backlog et agents.

## Non livré / non certifié
Les 49 modules source Fastify ne sont pas encore tous portés fonctionnellement. Les migrations historiques n'ont pas été rejouées. La baseline canonique V22 approuvée décrit uniquement les 48 tables réellement créées par les migrations cibles; elle ne constitue pas le modèle métier complet des 49 modules source ni une preuve de parité. La vérification d'identité hors bande prouvée, la récupération autonome (distribution automatisée et vérification opérateur), la gestion exhaustive du RBAC, la gestion centralisée des secrets/rotations des clés API, calcul automatique des échéances, escalades et notifications Workflow, budgets Procurement, RLS des domaines non livrés, interface utilisateur, extension du catalogue MSI et des unités/conversions, seuils de stock, inventaire physique, expédition/réception différée et stock en transit, intégration transactionnelle des réceptions Procurement au ledger Stock/Lots, ajustements/éliminations de stock, chaîne du froid, réplication offline générale avec versions/tombstones métier, FX, clôture comptable, rapprochement bancaire et intégration des budgets/paiements Procurement restent à porter.

La documentation OpenAPI couvre les 79 opérations actuellement exposées, pas les routes hypothétiques des domaines non portés. Le dictionnaire et l'ERD décrivent le schéma V22 observé, sans validation métier complète. Les procédures de transition des rôles et de sauvegarde/restauration sont documentées, mais leur exécution en production, les objectifs RPO/RTO et la stratégie de rétention restent à approuver par environnement. Les décisions déjà approuvées sont consignées dans les ADR-0001 à ADR-0013; les arbitrages métier ouverts ne doivent donner lieu à des contrats ou ADR qu'après validation.

La mesure de couverture unit-only a passé 82 tests sur 12 fichiers : 32,30 % des statements, 33,22 % des lignes, 33,54 % des branches et 21,57 % des fonctions. La suite PostgreSQL a également repassé 47 tests sur 10 fichiers après application des 23 migrations actives à un PostgreSQL 16 épinglé et jetable, supprimé ensuite. Aucun seuil d'acceptation de couverture n'est défini; la mesure unit-only n'inclut pas les intégrations PostgreSQL ni les tests E2E et ne vaut pas gate de release.

Un dump custom PostgreSQL a aussi été restauré sur une base isolée après les 23 migrations actives : 43 policies RLS, deux triggers d'audit et les refus runtime d'accès à `knex_migrations` et d'écriture sur `tenants` ont été vérifiés. Conteneur et volume supprimés; aucune sauvegarde ou restauration de production n'a été exercée.

Voir le [rapport V2.8 de certification](roadmap/V28-CERTIFICATION-REPORT.md) pour la matrice de preuves, la décision NO-GO et les critères restants.

## Validation locale récente
La validation générale antérieure pour Stock/Auth/RBAC/transferts/Workflow/Procurement/Lots/Finance/Offline a passé `npm run check:no-ts`, `npm run build` (76 fichiers JavaScript), 66 tests unitaires et 42 tests d'intégration PostgreSQL/HTTP avec Vitest 5.1.0. Les intégrations ont été exécutées sur un PostgreSQL 16 éphémère; elles couvrent le 429 login, le stockage partagé des limites entre instances, l'incrément concurrent, l'expiration glissante et le nettoyage. Les 14 migrations cibles de cette validation ont passé un cycle complet `up/down/up` sur PostgreSQL éphémère vide; aucune migration historique n'a été exécutée. `npm audit` et `npm audit --omit=dev` ne signalent aucune vulnérabilité; la CI bloque aussi sur les vulnérabilités de dépendances verrouillées. Les images API et migration ont été reconstruites depuis le lockfile avec `npm ci --omit=dev`; elles s'exécutent sous UID 65532, sans Vitest, npm ni Corepack. BuildKit génère une attestation SBOM pour chaque image et la CI vérifie la construction et les propriétés des deux images. Compose est valide. PostgreSQL a été initialisé sous l'utilisateur `postgres` avec filesystem read-only, `tmpfs` dédiés et `no-new-privileges`, puis a passé `pg_isready`; la référence officielle PostgreSQL 16 Alpine est maintenant épinglée à un digest, sans validation locale de ce nouveau digest. Les scénarios couvrent l'isolation tenant/RLS, l'idempotence, la concurrence/atomicité métier, les modules Procurement/Offline, la Finance, la configuration des secrets, les permissions HTTP, les ACL runtime et l'audit append-only. La migration Auth est appliquée au volume local de développement et le premier administrateur du tenant `SIGASP-DEV` a été créé et vérifié actif. L'API n'est pas démarrée dans l'environnement de travail. Ces validations ne certifient pas les autres domaines ni la production.

Lors des lots MFA précédents, les 16 migrations actives ont été appliquées dans une base PostgreSQL 16 jetable; les migrations MFA et politique MFA ont ensuite passé `down/up` et les contrôles RLS forcée sur leurs tables. Le runner d'intégration est séquentiel car les fichiers partagent la base et appliquent leurs migrations. Aucune migration historique n'a été exécutée.

Après l'ajout des récupérations administrées du mot de passe et du MFA, la validation locale passe `npm run check:no-ts`, `npm run build` (81 fichiers JavaScript) et 72 tests unitaires sous Vitest 5.1.0. La suite d'intégration complète PostgreSQL couvre 45 tests dans 10 fichiers, dont l'émission/expiration/rejeu de jeton, les limites HTTP, les sessions révoquées et le reset MFA avec ré-enrôlement. Les 18 migrations actives sont appliquées sur PostgreSQL 16 jetable; la migration MFA recovery a passé `down/up`. Aucune migration historique n'a été exécutée et la base jetable a été supprimée.

Pendant les audits V23–V27, `npm run test:unit --workspace @sigasp/api` a passé 82 tests sur 12 fichiers; `npm run test:integration --workspace @sigasp/api` a passé 47 tests PostgreSQL sur 10 fichiers. La suite intégration a utilisé PostgreSQL 16 épinglé, le bootstrap officiel des rôles et un conteneur sans volume persistant, arrêté après exécution. Les tests historiques ciblés V23 (14 unitaires, 9 PostgreSQL) et V24 (20 sur 4 fichiers) sont également documentés dans leurs rapports. Aucune migration historique n'a été exécutée.

Après l'ajout des clés API, `npm run check:no-ts`, le build (82 fichiers JavaScript), les 73 tests unitaires et les 46 tests d'intégration PostgreSQL (10 fichiers) passent sous Vitest 5.1.0. Les scénarios Auth vérifient le step-up MFA à usage unique, le hash seul, les scopes, l'isolation tenant, l'expiration, la révocation et l'invalidation après reset de mot de passe ou MFA. Les 19 migrations cibles ont été appliquées sur PostgreSQL 16 jetable; `202611160004_api_keys.js` a passé `down/up` et RLS forcée. Aucune migration historique n'a été exécutée et les bases/conteneurs jetables ont été supprimés. Le statut reste « socle validé localement — non certifié production ».

Après le double contrôle du reset MFA, `npm run check:no-ts`, le build (83 fichiers JavaScript) et les 73 tests unitaires passent; les 46 tests d'intégration des 10 fichiers passent sur PostgreSQL 16 jetable. Le parcours de récupération vérifie notamment le refus d'un step-up MFA invalide, l'auto-approbation, la référence divergente, l'approbateur distinct, l'expiration, l'audit et la révocation. La migration cible `202611170001_mfa_recovery_approval.js` a passé `down/up` et la vérification de RLS forcée; aucune migration historique n'a été exécutée et le conteneur jetable a été supprimé. Ces validations ne certifient pas la production.

Après l'ajout des transferts inter-entrepôts immédiats, `npm run check:no-ts`, le build (84 fichiers JavaScript), 73 tests unitaires et 46 tests d'intégration dans 10 fichiers passent. Les 20 migrations cibles ont été appliquées dans PostgreSQL 16 jetable; la migration `202611170002_cross_warehouse_transfers.js` a vérifié le rétro-remplissage des transferts existants, son cycle `down/up`, la RLS forcée, les FK composites et l'immutabilité de l'entrepôt destination, sans migration historique. L'intégration valide le déplacement atomique entre dépôts, l'audit des deux côtés, le rejet d'un emplacement rattaché au mauvais entrepôt et le refus d'une mutation de la destination combinée à une annulation. Le conteneur jetable a été supprimé. La portée reste limitée aux transferts immédiats, sans stock en transit.

Après la complétion de l'audit de cycle de vie Transferts, `npm run check:no-ts`, le build (84 fichiers JavaScript), 73 tests unitaires et 46 tests d'intégration PostgreSQL passent. Les événements de création, mouvement, exécution, annulation et demande d'approbation portent le `requestId` HTTP; les états avant/après, direction des mouvements, référence d'instance Workflow et absence de doublons sur rejeu sont vérifiés. La corrélation IP/appareil et la rétention restent des décisions globales non résolues.

Après l'ajout des affectations et délégations Workflow, `npm run check:no-ts`,
`npm run build` (85 fichiers JavaScript), 75 tests unitaires et 46 tests
d'intégration PostgreSQL passent. PostgreSQL 16 vérifie l'affectation
idempotente concurrente, le refus d'un autre approbateur, la délégation par le
titulaire, la transition et l'audit; la migration `202611170003` a passé
`down/up` et la vérification de RLS forcée, de policy tenant et du trigger
append-only. Aucune migration historique n'a été exécutée. Les SLA
automatiques, escalades et notifications restent hors périmètre; le statut
reste non certifié production.

Après l'ajout des échéances explicites et de la détection des retards Workflow,
`npm run check:no-ts`, `npm run build` (86 fichiers JavaScript), 82 tests
unitaires et 47 tests d'intégration PostgreSQL/HTTP dans 10 fichiers passent.
Les intégrations vérifient l'échéance après délégation, son retrait après
transition, le plafond exact de 100 résultats, le refus RBAC HTTP et l'absence
de fuite inter-tenant.
Le contrat OpenAPI documente aussi `dueAt` facultatif/null pour une
réaffectation et le corps strict de délégation; le test ciblé de génération du
contrat passe.
La migration
`202611170004_workflow_assignment_deadlines.js` a passé un `down/up` ciblé sur
PostgreSQL 16 jetable; les deux colonnes, l'index partiel et la RLS forcée ont
été vérifiés. Aucune migration historique n'a été exécutée; la base jetable a
été supprimée. Les SLA automatiques, escalades et notifications restent
ouverts; le statut reste « socle validé localement — non certifié production ».

Après la complétion du contrat OpenAPI Workflow, `npm run check:no-ts`,
`npm run build` (87 fichiers JavaScript) et les 82 tests unitaires passent. Le
test d'intégration ciblé sur PostgreSQL 16 vérifie les huit opérations,
schémas de requête/réponse, paramètres UUID et sécurité Bearer; il passe sur
une base jetable avec les migrations actives, sans exécuter de migration
historique. L'OpenAPI des autres domaines reste à compléter; ce résultat ne
constitue pas une certification production.

Après la documentation OpenAPI Procurement, `npm run check:no-ts`, `npm run
build` (88 fichiers JavaScript) et 82 tests unitaires passent. Le test
d'intégration PostgreSQL ciblé vérifie désormais les 24 opérations Workflow
et Procurement, y compris les corps, filtres, réponses, erreurs de validation
et sécurité Bearer. Il s'exécute sur PostgreSQL 16 jetable; aucune migration
historique n'est exécutée. Les contrats des autres domaines et les limites de
production restent ouverts.

Après la documentation OpenAPI Lots, `npm run check:no-ts`, le build (90
fichiers JavaScript) et 82 tests unitaires passent. Le test PostgreSQL ciblé
vérifie 28 opérations des domaines Workflow, Procurement et Lots; les formes
de réponse Lots respectent les clés réellement renvoyées par les commandes et
lectures. Les migrations historiques ne sont pas exécutées; l'OpenAPI des
autres modules et les autres critères de préparation production restent
ouverts.

Après la documentation OpenAPI Finance, `npm run check:no-ts`, le build (91
fichiers JavaScript) et 82 tests unitaires passent. Le test d'intégration
PostgreSQL vérifie le contrat généré pour 39 opérations Workflow, Procurement,
Lots et Finance, avec les réponses décimales, paramètres, sécurité et erreurs.
Le test ciblé passe sur PostgreSQL 16 jetable; aucune migration historique
n'est exécutée. Les contrats des autres domaines et la certification
production restent ouverts.

Après la documentation OpenAPI Offline, `npm run check:no-ts`, le build (92
fichiers JavaScript) et 82 tests unitaires passent. Le test ciblé de génération
OpenAPI PostgreSQL vérifie désormais 45 opérations Workflow, Procurement, Lots,
Finance et Offline, dont les schémas de séquences, résultats d'outbox, erreurs
et sécurité Bearer; 14 autres tests du fichier sont ignorés par le filtre.
Aucune migration historique n'est exécutée. La suite d'intégration complète,
les contrats des autres domaines et les critères de certification restent
ouverts.

Après la documentation OpenAPI Stock, `npm run check:no-ts`, le build (93
fichiers JavaScript) et 82 tests unitaires passent. Le test ciblé de génération
OpenAPI PostgreSQL vérifie 54 opérations Stock, Workflow, Procurement, Lots,
Finance et Offline, notamment les filtres, réponses réellement émises,
paramètres, erreurs et sécurité Bearer. Il n'exécute qu'un cas du fichier
d'intégration (14 ignorés) et ne remplace pas la suite PostgreSQL complète.
Les contrats Auth et Transferts, les validations de production restantes et la
certification restent ouverts.

Après la documentation OpenAPI Transferts, le test PostgreSQL ciblé passe et
vérifie 59 opérations Stock, Transferts, Workflow, Procurement, Lots, Finance
et Offline. `npm run build` valide 94 fichiers JavaScript et les 82 tests
unitaires passent; le contrôle no-TS passe également. Le test d'intégration
sélectionne uniquement la génération OpenAPI (14 cas ignorés) sur PostgreSQL
16 jetable, dont le volume est supprimé après exécution. Le contrat Auth,
l'intégration PostgreSQL complète et les critères de certification restent
ouverts.

Après la documentation OpenAPI Auth, le test PostgreSQL ciblé passe et vérifie
78 opérations Auth, Stock, Transferts, Workflow, Procurement, Lots, Finance et
Offline. Le contrat couvre les réponses sensibles MFA/récupération/clé API et
la distinction publique/Bearer; les secrets sont documentés sans exemples.
`npm run check:no-ts`, le build (95 fichiers JavaScript) et les 82 tests
unitaires passent. Seul le test de génération OpenAPI a été sélectionné (14
autres tests ignorés); le reste de la certification production demeure ouvert.

Après la documentation de `GET /health`, le contrat OpenAPI couvre les 79
opérations HTTP exposées, y compris les réponses de disponibilité et
d'indisponibilité de la base sans détails de connexion. Le test cumulatif
vérifie le nombre total d'opérations et la route publique Health. Cette
complétion documentaire ne certifie ni les comportements runtime de tous les
endpoints ni la préparation production.

La séparation des rôles runtime/migration est mise en œuvre pour les volumes neufs et CI; la transition d'un ancien volume persistant reste à exécuter sur un clone puis par environnement. La CI teste aussi le cycle dump/restauration sur une base isolée et vérifie policies RLS, triggers d'audit et ACL runtime. Les images API et migration utilisent maintenant une base Node 22 distroless épinglée, s'exécutent sous UID 65532 et n'embarquent ni npm ni Corepack; l'image API est également en lecture seule avec `/tmp` isolé, capacités supprimées et escalade désactivée. Compose utilise une image PostgreSQL épinglée et configure ce conteneur sous l'utilisateur `postgres`, en lecture seule avec `tmpfs` dédiés et `no-new-privileges`. BuildKit génère une SBOM pour les deux images applicatives. Localement, les builds et contrôles des deux images passent, l'image migration a appliqué les 13 migrations cibles sur PostgreSQL jetable et l'API a répondu au healthcheck avec le filesystem en lecture seule sur cette base; PostgreSQL a aussi été initialisé sous `postgres` avec racine read-only. La CI vérifie ces propriétés et bloque sur les CVE critiques/hautes corrigibles des images API, migration et PostgreSQL. Les tentatives de scan Trivy local n'ont pas produit de résultat : le premier téléchargement de base a échoué (`INTERNAL_ERROR`) et la seconde analyse a dépassé son délai de 15 minutes; le nouveau digest PostgreSQL et la gate CI distante restent à valider. Sauvegarde chiffrée, rétention, RPO/RTO et répétition depuis une sauvegarde de production restent à mettre en place. Voir [ADR-0004](architecture/ADR-0004-postgresql-role-separation.md), la [procédure de transition](operations/POSTGRES-ROLE-TRANSITION.md) et la [procédure de sauvegarde/restauration](operations/POSTGRES-BACKUP-RESTORE.md).

## Limites de validation
### Baseline V21 vérifiée le 18 novembre 2026

Une base PostgreSQL 16 jetable séparée a créé les rôles bootstrap,
runtime et migrator, puis a appliqué les 23 migrations actives via Knex.
Les contrôles ont passé : `npm run check:no-ts`, build des 95 fichiers
JavaScript, 82 tests unitaires, 47 tests PostgreSQL/HTTP et `npm audit --omit=dev`
avec zéro vulnérabilité de production. Aucun fichier de
`SIGASP/backend/db/migrations` ni aucune migration historique n'a été lancé.
Cette validation confirme le socle local, pas une certification production.

### Audit de schéma V22

Sur PostgreSQL 16.15 jetable, les 23 migrations actives ont créé 48 tables
applicatives, toutes possédées par `sigasp_migrator`. Les 48 tables du
dictionnaire correspondent exactement à celles de la base. Les 43 tables
tenant-scoped ont une RLS forcée et une policy vérifiant `app.tenant_id`.
L'audit a trouvé huit entités manquantes dans l'ERD; elles ont été ajoutées.
Le catalogue physique complet recense 459 colonnes, 349 contraintes et
176 index. À la demande explicite du demandeur, ce modèle existant est
approuvé comme baseline canonique V22 dans ce seul périmètre; son mandat
organisationnel n'est pas vérifiable et les domaines non livrés restent hors
approbation. Voir [ADR-0013](architecture/ADR-0013-v22-canonical-schema-approval.md).
Les 47 tests
PostgreSQL/HTTP, le contrôle no-TS et le build (95 fichiers JavaScript)
repassent après cette correction documentaire. Voir le
[rapport d'audit V22](database/SCHEMA-AUDIT-V22.md) et le
[catalogue PostgreSQL](database/POSTGRES-SCHEMA-CATALOG-V22.md).

Les migrations historiques n'ont pas été rejouées. Le schéma métier complet doit être reconstruit et validé par domaines; les tables de l'inventaire sont des objets repérés dans les sources, pas une preuve de schéma final cohérent. Récupération autonome de compte, preuve de vérification d'identité hors bande, RBAC exhaustif, RLS complète, SLA automatiques/escalades/notifications Workflow, budgets Procurement, intégration réceptions/chaîne du froid Lots, versions et tombstones offline métier, FX/clôtures, paiement de factures et rapprochement comptable restent à porter. Les écarts documentés sont détaillés dans les [analyses V23](roadmap/V23-STOCK-SOURCE-ANALYSIS.md), [V24](roadmap/V24-WORKFLOW-PROCUREMENT-SOURCE-ANALYSIS.md) et [V25–V27](roadmap/V25-V27-DOMAIN-GAP-ANALYSIS.md). Le statut reste « socle validé localement — non certifié production ».
