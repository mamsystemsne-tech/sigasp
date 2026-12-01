# Statut exécutif — SIGASP V2

## Décision
Reconstruction indépendante de l'API source Fastify vers NestJS, en JavaScript CommonJS. Knex/PostgreSQL sont l'unique couche de persistance. Les huit domaines demandés restent le périmètre fonctionnel de référence.

**Portée du MVP :** l'API NestJS reste le socle métier. `apps/web` livre connexion/MFA, consultation des commandes Procurement et création append-only de réceptions sur les contrats existants. Le shell et le cadre d'accès Gull sont adaptés avec l'autorisation explicite du demandeur pour copier, transférer et modifier ses assets. L'adaptation n'ajoute pas de PATCH/DELETE, règle métier, table ou route API, et n'importe ni Prisma ni les parcours métier LIBRARY. Elle ne signifie ni parité pixel par pixel ni parité avec les 49 modules source. Voir l'[évaluation UI/UX LIBRARY](roadmap/LIBRARY-WEB-UI-ASSESSMENT.md) et [ADR-0016](architecture/ADR-0016-web-api-session.md).

**État de livraison au 27 novembre 2026 : GO local du socle applicatif, NO-GO release et production.** Les 24 migrations actives, le build, 83 tests unitaires, 7 tests web, 2 E2E mock, 48 tests PostgreSQL d’intégration, 2 E2E PostgreSQL réels, `check:no-ts`, l’audit npm et actionlint passent selon la requalification documentée. Les quatre images finales API, migrator, web et PostgreSQL ont zéro finding Trivy CRITICAL/HIGH dans le scan documenté; le replay local des images finales a appliqué les migrations et obtenu HTTP 200 sur `/api/v1/health`. L’URL `https://github.com/mamsystemsne-tech/sigasp.git` est configurée en `origin`, mais `git ls-remote --heads origin` ne retourne aucune branche : aucune CI distante n’est encore vérifiable. Un JWT non-placeholder a été trouvé dans deux révisions historiques du `.env`; la copie de revue retire ce fichier de l’historique `master`, mais le dépôt source n’a pas été réécrit ni publié. Restauration production, RPO/RTO, secrets de production, domaine/TLS/proxy, observabilité, rollback, responsabilités d’exploitation et arbitrages métier restent non vérifiés ou à approuver. Voir le [rapport de readiness](roadmap/PRODUCTION-READINESS-2026-11-26.md) et le [rapport V2.8](roadmap/V28-CERTIFICATION-REPORT.md).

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
- Web MVP `apps/web` : client API Bearer à jetons volatils, connexion et enrôlement MFA, composants UI originaux réutilisables, liste/détail des commandes et formulaire de réception partielle idempotent. Aucun PATCH/DELETE, aucun code LIBRARY, aucun changement OpenAPI ou schéma.
- Modules de domaine enregistrés : Stock, Transferts, Workflow, Procurement, Lots, Finance, Triangulation, Offline.
- Docker Compose PostgreSQL/API/web; images API, migration et Next standalone non-root; scripts racine de démarrage/build des deux workspaces.
- Garde-fous de configuration production : secrets runtime/migrator/JWT robustes et distincts, placeholders refusés; l'initialisation des nouveaux volumes vérifie les secrets des rôles DB.
- Migrations PostgreSQL : les catalogues tenants/RBAC sont en lecture seule pour runtime, l'état des migrations lui est inaccessible et l'audit ne peut être modifié/supprimé par runtime.
- Dossier de conception, inventaire source, cartographie migrations, risques, backlog et agents.

## Non livré / non certifié
Les 49 modules source Fastify ne sont pas encore tous portés fonctionnellement. Les migrations historiques n'ont pas été rejouées. La baseline canonique V22 approuvée décrit uniquement les 48 tables réellement créées par les migrations cibles; elle ne constitue pas le modèle métier complet des 49 modules source ni une preuve de parité. Restent à livrer ou valider : vérification d'identité hors bande, récupération autonome (distribution automatisée et vérification opérateur), gestion exhaustive du RBAC, gestion centralisée des secrets/rotations des clés API, calcul automatique des échéances, escalades et notifications Workflow, budgets Procurement, RLS des domaines non livrés, couverture web des autres domaines, CORS/RBAC dans l'environnement cible, accessibilité complète, compatibilité de la CSP nonce et revue XSS dans l'environnement cible, charge SSR et politique CDN/reverse proxy, extension du catalogue MSI et des unités/conversions, seuils de stock, inventaire physique, expédition/réception différée et stock en transit, rapprochement historique des réceptions Procurement, ajustements/éliminations de stock, chaîne du froid, réplication offline générale avec versions/tombstones métier, FX, clôture comptable, rapprochement bancaire et intégration des budgets/paiements Procurement.

La documentation OpenAPI couvre les 79 opérations actuellement exposées, pas les routes hypothétiques des domaines non portés. Le dictionnaire et l'ERD décrivent le schéma V22 observé et le delta V23, sans validation métier complète; l'UI n'ajoute aucun objet de données ni contrat API. Le parcours Procurement→Stock/Lots borné par ADR-0015 est implémenté et testé sur PostgreSQL jetable; l'E2E web réel couvre maintenant le cas de réception borné, mais pas tous les contrôles HTTP/RBAC du backend ni le backfill des anciennes réceptions. Les tests web incluent deux scénarios Playwright mock et deux scénarios réels contre NestJS/PostgreSQL jetables. Les contrôles responsive ne constituent pas une certification d'accessibilité. Les procédures de transition des rôles et de sauvegarde/restauration sont documentées, mais leur exécution en production, les objectifs RPO/RTO et la stratégie de rétention restent à approuver par environnement. Les décisions d'architecture approuvées sont consignées dans les ADR-0001 à ADR-0017; les arbitrages métier ouverts ne doivent donner lieu à des contrats ou ADR qu'après validation.

Sous délégation explicite, l'ADR-0014 fixe un environnement de qualification local jetable (PostgreSQL 16 et conteneurs isolés, sans données de production) et un plancher unit-only anti-régression de 32 % statements, 33 % lignes, 33 % branches et 21 % fonctions. Après l'ajout du parcours V23, 83 tests sur 12 fichiers mesurent 32,18 %, 33,08 %, 33,44 % et 21,42 % respectivement; les quatre planchers passent. Cette garde n'est ni un objectif de qualité métier ni un gate de production. La suite PostgreSQL a aussi passé 48 tests sur 10 fichiers après application des 24 migrations actives à un PostgreSQL 16 jetable.

Un dump custom a été restauré le 21 novembre sur PostgreSQL 16 jetable après les 24 migrations actives, dans `sigasp_restore` : 43 tables tenant-scoped avec RLS forcée, deux triggers d'audit et ACL runtime vérifiés (lecture `tenants` permise, lecture `knex_migrations` et écriture `tenants` refusées). Le conteneur sans volume persistant a été supprimé. Aucune sauvegarde ou restauration de production, chiffrement, rétention ni RPO/RTO n'a été exercé ou approuvé.

Le même jour, les images de production API et migration ont été reconstruites avec SBOM BuildKit depuis le checkout courant (digests locaux `sha256:2184d259…` et `sha256:ab684d7f…`, UID 65532). L'image migration a appliqué les 24 migrations au PostgreSQL jetable; l'API read-only/capacités retirées a répondu 200 au healthcheck (`database: up`). Le scan Trivy de ces deux nouvelles images n'a pas été réalisé, le téléchargement de la base échouant via les sources officielles testées.

Voir le [rapport V2.8 de certification](roadmap/V28-CERTIFICATION-REPORT.md) pour la matrice de preuves, le GO local/socle vérifié, le NO-GO production et les critères restants.

## Validation locale récente
La livraison exécutable finale est `release/sigasp-platform-2.0.0.zip` avec le lanceur `START-MVP.bat`; l'extraction confirme `scripts/start-mvp.ps1` syntaxiquement valide, aucun fichier secret `.env`, aucune dépendance/cache/archive interne. L’extraction clean-room sur ports dynamiques a construit les quatre images, appliqué les 24 migrations, créé le seed/admin, démarré API/web/PostgreSQL, vérifié login `ORG_ADMIN` et web HTTP 200, puis supprimé conteneurs, réseau et volume temporaires. Le checksum actuel est référencé dans `release/sigasp-platform-2.0.0.zip.sha256.txt`. Cette archive est livrable localement mais ne vaut pas publication registre, CI distante ou GO production.
Une livraison Windows locale doit être lancée via `START-MVP.bat` ou `npm run mvp:start`. Le lanceur crée `.env.mvp.local` avec des secrets aléatoires, construit les images, lance un projet Compose isolé, applique explicitement les migrations, initialise `SIGASP-DEV` et bootstrappe au besoin l’administrateur local sans afficher le mot de passe. `npm run mvp:package` produit `release/sigasp-platform-2.0.0.zip`; l’archive exclut `.env`, les historiques de secrets, `node_modules`, `.next`, les tests, caches et logs. Ce livrable est exécutable localement mais ne vaut ni registre distant, ni CI, ni GO production.
Le 28 novembre 2026, `.env.mvp.local` autorise désormais les deux origines web locales `http://localhost:3001` et `http://127.0.0.1:3001`; l'API a été recréée uniquement. Les preflights des deux origines retournent 204 avec leur `Access-Control-Allow-Origin`, tandis que `evil.example` reste sans autorisation. Le login navigateur réel passe HTTP 200 sur les deux origines avec le shell visible et zéro erreur console. Ce changement concerne uniquement le fichier local ignoré par Git; la cible/les origines de production restent à approuver.
Le 28 novembre 2026, les routes protégées `/api/v1/auth/me`, `/api/v1/procurement/orders` et `/api/v1/stock/locations` retournent HTTP 401 sans Bearer. Le preflight CORS autorise `http://localhost:3001` et ne renvoie aucun `Access-Control-Allow-Origin` pour `http://evil.example`. Les en-têtes web live vérifient CSP nonce, `DENY`, `nosniff`, `Referrer-Policy` et `Permissions-Policy`; aucun `Set-Cookie` n'est présent dans la réponse d'accueil.
Le 28 novembre 2026, le compte local `ORG_ADMIN` a été vérifié contre les API Procurement/Stock: 44 permissions, 0 commande et 0 emplacement dans le tenant neuf. Le navigateur affiche l'état vide `Aucune commande à afficher` avec sa description, sans erreur console. Aucun fournisseur, offre, commande, réception ou emplacement synthétique n'a été créé dans le volume persistant.
Le 28 novembre 2026, le navigateur réel confirme aussi le cycle de session du MVP: login HTTP 200, logout immédiat vers le formulaire, rechargement retournant au formulaire sans session mémorisée, zéro clé dans `localStorage`/`sessionStorage` et zéro erreur console. Cette preuve couvre la volatilité des jetons dans l'onglet, pas la révocation distante, la réplication ni un stockage sécurisé multi-instance.
Le 28 novembre 2026, le navigateur réel a réussi la connexion locale du compte `admin@sigasp.local` avec l'origine autorisée `http://localhost:3001` : login HTTP 200, accès au shell `Réceptions de commandes`, e-mail du compte visible dans le menu et zéro erreur console. Un premier essai sur `http://127.0.0.1:3001` a été refusé par CORS, comme prévu tant que `CORS_ORIGINS` ne contient pas explicitement cette seconde origine; cet échec ne remet pas en cause l'origine `localhost` documentée. Le script temporaire Playwright a été supprimé.
Le 1er décembre 2026, `npm run test:e2e:web` se termine naturellement sous Windows avec le code 0 : 2 scénarios passés, 0 échoué et 0 ignoré. Cette exécution ferme le blocage local de fin de processus Playwright; elle ne constitue pas un run CI distant.
Le 1er décembre 2026, le scanner Trivy épinglé analyse les quatre images CI locales API, migrator, web et PostgreSQL avec le code 0 et aucun finding CRITICAL/HIGH sous `--ignore-unfixed`. Les digests exacts et la portée sont consignés dans le [rapport de readiness](roadmap/PRODUCTION-READINESS-2026-11-26.md). Cela ne remplace pas la CI distante ni le scan des images effectivement promues; release/production restent NO-GO.
Le 27 novembre 2026, le compte administrateur local du tenant `SIGASP-DEV` a été créé via le bootstrap documenté `npm run auth:bootstrap`, puis vérifié par un login réel contre l'API isolée. La base contient exactement un tenant, un utilisateur et le rôle `ORG_ADMIN`. L'identifiant local est `admin@sigasp.local`; le mot de passe aléatoire n'est conservé que dans `.env.mvp.local`, fichier déjà exclu de Git, sous `LOCAL_ADMIN_PASSWORD`. Les tentatives temporaires de bootstrap sont retirées du fichier. API, web, PostgreSQL restent sains; les endpoints répondent HTTP 200. Ce compte est strictement local au volume `sigasp-mvp-local` et ne doit pas être repris comme identifiant de production.
Le 25 novembre 2026, le MVP a été lancé dans le projet Compose isolé `sigasp-mvp-local` : PostgreSQL est sain, les 24 migrations actives sont appliquées, API et web répondent HTTP 200, et le nonce CSP correspond au HTML rendu. Le volume neuf `sigasp-mvp-local_sigasp_pgdata` est distinct; l'ancien volume `sigasp_nestjs_complete_v2_sigasp_pgdata` reste intact. Le seed de développement a créé le tenant documenté `SIGASP-DEV`; son rejeu confirme l'idempotence et l'absence d'utilisateur. Un dump custom restauré dans une base locale temporaire conserve les 43 tables tenant-scoped avec RLS forcée, les 2 triggers d'audit et les ACL runtime attendues; seul le fichier tmpfs et la base de restauration ont été supprimés. Sur PostgreSQL 16 sans volume, `npm run test:integration` passe 48/48 et `npm run test:e2e:web:real` passe 2/2. Le build, `check:no-ts`, les 83 unitaires, 7 tests web, 2 E2E mock et `npm audit --audit-level=low` (0 vulnérabilité) passent aussi. Aucun administrateur n'a été créé; le bootstrap initial reste nécessaire avant connexion.
Une tentative Trivy supplémentaire sur le candidat officiel PostgreSQL `sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d` n'a transféré que 15,26 KiB sur 136,93 MiB en 331 secondes. Elle a été arrêtée avant analyse; aucun nouveau verdict CVE n'est revendiqué et la gate release reste NO-GO.
Le scan Trivy du nouveau web, tenté le 24 novembre avec le digest de la CI, a échoué avant analyse : la DB s'est arrêtée à 2,54 MiB/136,70 MiB (`unexpected EOF`). Deux nouvelles tentatives avec le scanner CI épinglé (0.76.2) sont restées sans DB exploitable : miroir GCR bloqué à 0 octet après 11 minutes, puis miroir public ECR sans transfert/cache après 5 minutes. Le 25 novembre, Docker Desktop a été relancé; le candidat web `sigasp-web:gate-20261125` est construit au digest `sha256:843667b1605c4c6cdb79c4770a2e18317f3eb9b206ae84b01f944a43dc2bec3a`, l'API au digest `sha256:32836d41d5f5967900dc5fadd262d98766c4fe656d615789d2887e87f7da34ee` et la migration au digest `sha256:f9fc055e4ced1649b8f184d97098fc0ea7888b3137f8c6f56a7388d5fffc6370`; les trois utilisent UID 65532. Le smoke web restreint répond HTTP 200. L'image migration applique les 24 migrations sur PostgreSQL 16.16 jetable, puis l'API démarre avec les routes attendues sur le même chemin de qualification. Les nouvelles tentatives Trivy via GHCR/ECR sont restées sans téléchargement exploitable de DB après 10 minutes et ont été arrêtées. Aucun verdict CVE web/API/migration/PostgreSQL n'est revendiqué; la gate image de release reste NO-GO.
Le tag canonique `sigasp-web:local` a depuis été reconstruit avec l'URL API locale documentée et testé en conteneur restreint : HTTP 200, nonce renouvelé et propagé, CSP sans `unsafe-*`; ce digest n'a pas de résultat Trivy.
La revue statique locale des parcours Auth/Procurement n'a trouvé aucun sink HTML brut, exécution dynamique ou URL de navigation API-driven; les données dynamiques vues sont rendues comme texte React. Cette revue partielle ne ferme pas la gate XSS exhaustive ni les contrôles de l'environnement cible.
Le 24 novembre, `npm run build` passe (96 fichiers JavaScript contrôlés; Next confirme `/` et `/_not-found` en rendu dynamique), `npm run test:unit` (83/83), `npm run test:web` (7/7), `npm run test:e2e:web` (2/2), `npm run check:no-ts`, `npm audit --audit-level=low` (0 vulnérabilité) et `git diff --check` passent. Les E2E vérifient les nonces uniques et propagés aux scripts, `connect-src` limité à l'origine API mock, absence de directives `unsafe-*` en production et zéro violation CSP navigateur. Le contrôle de contraste parcourt les nœuds texte rendus, champs et placeholders des états visités, et échoue sur les ratios mesurables inférieurs à 4,5:1 (texte courant) ou 3:1 (grand texte); les fonds image et opacités de groupe non mesurables sont exclus. L'image Docker web a aussi été reconstruite puis testée sous UID 65532, racine read-only, capacités retirées et sans URL API au runtime : page et login mock HTTP 200, aucune violation CSP. Un smoke Chromium manuel de `next dev` renvoie 200 sans violation (exceptions locales style/eval pour Next/Turbopack). La suite PostgreSQL (48/48) et les E2E réels (2/2) ont aussi été relancés avec succès sur une base PostgreSQL 16.16 jetable (digest `sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d`), sans volume persistant ni migration historique. La configuration Compose a été parsée avec une clé MFA éphémère fournie au processus; le `.env` local ne contient pas `MFA_ENCRYPTION_KEY`, donc aucun service Compose n'a été démarré et aucun secret existant n'a été modifié. La revue WCAG complète, les contrastes non mesurables, le lecteur d'écran, la revue XSS complète, CORS/TLS et charge/cache en environnement cible ne sont pas revendiqués.

Le 22 novembre 2026, l'adaptation du shell Gull et des fonds d'authentification a été complétée avec l'autorisation du demandeur. Les deux E2E mock continuent de couvrir MFA et shell. La suite réelle, sur base PostgreSQL 16 jetable après migration explicite, a révélé puis corrigé un défaut : le filtre `isActive` transformé par le contrôleur était reparsé comme chaîne par le service, ce qui faisait échouer le chargement des emplacements. Une régression HTTP PostgreSQL couvre maintenant ce filtre. Les 48 tests PostgreSQL et les deux E2E réels passent. Le parcours réel vérifie aussi le CORS local, le refus RBAC d'un rôle viewer, la réception persistée et son rejeu sans double mouvement Stock. Il ne valide pas les origines/CORS/TLS, comptes ou secrets de production, CSP/XSS ni l'accessibilité complète.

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

Le 19 novembre 2026, la validation locale complète a ajouté 83 tests unitaires
passants (32,37 % statements, 33,27 % lignes, 33,74 % branches, 21,57 %
fonctions) et 47 tests PostgreSQL/HTTP passants sur PostgreSQL 16 jetable. Après
séparation des validations runtime/migration, l'image migration a appliqué les
23 migrations actives; l'image API read-only a répondu 200 au healthcheck.
La base Trivy (134,84 MiB) a fini son téléchargement. Avec le scanner épinglé
de la CI, les scans locaux de l'image API et de l'image migration terminent
sans finding High/Critical; celui de l'image PostgreSQL échoue avec 1 Critical
et 26 High sur `usr/local/bin/gosu` (Go stdlib v1.24.6, versions corrigées
disponibles). GitHub Actions ne retourne aucun workflow ni run pour le dépôt
`mamsystemsne-tech/sigasp`, dont l'API GitHub indique qu'il est vide; aucun
remote n'est configuré dans ce checkout.

Les 20 et 21 novembre, le candidat PostgreSQL 16.16 n'a pas pu être téléchargé;
la tentative Docker Hub du 21 novembre a reçu seulement 13 409 648 octets sur
111 464 354 pour une couche (`unexpected EOF`). L'analyse Trivy précédente a
aussi échoué au téléchargement de sa base. La source officielle de cette image
utilise `gosu` 1.20, publié avec Go 1.24.6, donc ce digest n'est pas un correctif
démontré. Aucun changement de référence ou résultat de scan n'est revendiqué
pour le candidat; le NO-GO release demeure.

Revalidation locale du 21 novembre : `npm run check:no-ts` et `npm run build`
passent (96 fichiers JavaScript); `npm run test:unit` passe 83/83 tests;
`npm run test:integration` passe 48/48 tests dans 10 fichiers sur un PostgreSQL
16 jetable sans volume persistant. Le GO local du socle est confirmé; cela ne
lève ni la gate Trivy PostgreSQL ni les blocages de CI/environnement production.
Le rescannage PostgreSQL le même jour n'a pas atteint l'analyse : le miroir GCR
est resté à 0,73 %, GHCR a renvoyé `PROTOCOL_ERROR`, ECR et Docker Hub
`unexpected EOF`. Le résultat complet du 19 novembre (1 Critical, 26 High)
reste donc la dernière preuve disponible et conserve le NO-GO release.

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

### Packaging MVP web/API — 22 novembre 2026

`npm run dev` lance les deux workspaces (API `3000`, web `3001`); `npm run build`
construit l'API et Next standalone. Le build API contrôle 96 fichiers JS sans
erreur; les tests passent à 83/83 API unitaires, 7/7 web unitaires et 2/2
Playwright contre mock API. `npm run check:no-ts` passe et `npm audit
--audit-level=low` rapporte zéro vulnérabilité. Les versions React/React DOM
19.3.1, Playwright 1.65.1 et dépendances Nest compatibles ont été verrouillées;
Nest 12, dotenv 18 et Lucide 1 restent hors des plages majeures retenues.

`npm run docker:build` construit localement `sigasp-api:local`,
`sigasp-api-migrate:local` et `sigasp-web:local`. Le conteneur web distroless
UID 65532, filesystem read-only, sert la page HTTP 200 et le logo optimisé
HTTP 200. Un projet Compose jetable a appliqué les 24 migrations Knex actives
sur PostgreSQL 16; l'API a répondu HTTP 200 avec `database: up`, le web et son
optimiseur HTTP 200. Le volume de validation a été supprimé; les volumes
préexistants, dont `sigasp_nestjs_complete_v2_sigasp_pgdata`, n'ont pas été
modifiés. Les ports 3000/3001/5432 restent les valeurs par défaut; l'E2E
conserve 3100/3101. Le CSS Gull a été repris sélectivement; les assets
inutilisés, Tailwind non requis et polices distantes ne sont pas inclus.

La CI locale inclut maintenant tests web mock/réels, build et smoke de l'image
web, SBOM et scan Trivy. L'API GitHub Actions a retourné 0 workflow et 0
exécution pour le dépôt déclaré; aucune exécution distante ni scan Trivy du
nouveau web n'est attesté. Les E2E réels utilisent seulement des comptes
synthétiques et un CORS local; les origines/certificats de production,
l'accessibilité complète, la validation CSP/XSS en cible, la mesure de charge
SSR/cache CDN, restauration/RPO/RTO et exposition TLS restent hors gate.
Le `.env` local ne fournit pas actuellement `MFA_ENCRYPTION_KEY`; les tests
Compose ont utilisé des variables factices ou jetables, sans lire ni modifier
ce fichier. Aucun schéma, dictionnaire/ERD, route API ou contrat OpenAPI n'a
changé.

### Qualification de production complémentaire — 26 novembre 2026

L'audit complémentaire relance `npm.cmd run check:no-ts`, `npm.cmd run build`
(96 fichiers JavaScript), `npm.cmd run test:unit` (83/83), `npm.cmd run test:web`
(7/7) et `npm.cmd audit --audit-level=low` (0 vulnérabilité signalée) : tous
passent. Le scénario Playwright mock affiche 2/2 résultats réussis, mais le
processus ne se termine pas sur cet hôte Windows; interruption manuelle, code
1, donc la commande E2E n'est pas qualifiée comme passée.

Le scan Trivy épinglé a analysé le digest PostgreSQL officiel
`sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d`
(16.16) et échoue avec au moins un finding High/Critical; la version de
`gosu` observée est toujours 1.20 compilée avec Go 1.24.6. Le compte exact des
findings n'a pas été conservé, aucun total n'est revendiqué et le digest CI
reste inchangé. Aucun changement de table, migration, contrat API, dictionnaire,
ERD ou OpenAPI n'a été effectué. Le GO local antérieur reste limité au socle
déjà vérifié; le NO-GO release/production demeure. Voir le [suivi de
qualification du 26 novembre](roadmap/PRODUCTION-READINESS-2026-11-26.md).

### Mise à jour de requalification — 26 novembre 2026

La note de production courante remplace les constats locaux précédents : E2E mock 2/2 avec code 0; base officielle initiale 27 vulnérabilités High/Critical; image personnalisée corrigeant `gosu` et `libxml2` qualifiée avec 0 High/Critical dans Trivy. Les tests PostgreSQL réels passent (48 intégration, 2 E2E réels), build, `check:no-ts`, unitaires (83) et web (7) réussissent. Le travail sur l'image est décrit dans `docs/roadmap/PRODUCTION-READINESS-2026-11-26.md`. Le GO production reste refusé jusqu'à CI distante, vérification du workflow modifié et gates d'environnement/d'exploitation/métier.
### Requalification des images CI — 26 novembre 2026

Les derniers scans Trivy complets des images API, migration, web et PostgreSQL reconstruites avec SBOM passent à zéro finding High/Critical après mise à jour du digest Distroless (Debian 13.8) dans les Dockerfiles API/web et durcissement PostgreSQL. Les smokes runtime sont passés. Contrôles checkout courant : build, `check:no-ts`, 83 tests unitaires, 7 web, 2 E2E mock, 48 intégrations PostgreSQL, 2 E2E réels, audit npm à zéro et actionlint propre. Détails et preuves : `docs/roadmap/PRODUCTION-READINESS-2026-11-26.md`. Les modifications du workflow CI n'ont pas de résultat distant attesté, car origin est configuré mais aucune branche distante n'est publiée; le GO production reste refusé jusqu'à validation CI et définition/approbation des gates d'environnement et d'exploitation.

Qualification locale complémentaire : sur un réseau Docker et une base jetables, l'image migrator finale a appliqué les 24 migrations; l'image API finale, sous restrictions, a répondu HTTP 200 sur `/api/v1/health`. Les quatre images finales ont zéro finding CRITICAL/HIGH Trivy. `git diff --check` et actionlint passent. Production reste NO-GO jusqu'à la CI distante et aux gates d'environnement et d'exploitation.

### Readiness CI PostgreSQL — 27 novembre 2026

La readiness du service PostgreSQL dans le workflow exige désormais deux réponses SQL séparées de 5 secondes pour éviter le postmaster temporaire d'`initdb`; le provisioning des rôles active `ON_ERROR_STOP`. Les credentials DB CI sont aléatoires et propres à chaque run. Actionlint et le replay local du flux CI complet passent : provisioning, 24 migrations et health API 200. URL de dépôt référencée dans `package.json` : `https://github.com/mamsystemsne-tech/sigasp.git`; vérification distante sans HEAD/référence, origin configuré mais sans branche distante. Environnement visé indiqué : Docker/VM. CI distante et paramètres opérationnels de la VM restent à confirmer; production NO-GO.

Correctif secrets Git : `.gitignore` sépare désormais chaque motif; `.env` est retiré de l'index tout en restant local, et son JWT local a été renouvelé. Un ancien JWT non-placeholder demeure dans l'historique Git local; ne pas pousser avant décision de purge/réécriture de l'historique. `origin` est configuré sur l'URL confirmée, mais le dépôt distant ne publie aucune branche.

Requalification du checkout le 27 novembre 2026 : check:no-ts, audit npm (0 finding), actionlint 1.7.12, build, tests unitaires (83/83), web (7/7), E2E mock (2/2), PostgreSQL (48/48, relance active sur instance jetable) et E2E navigateur/API reel (2/2, base jetable) passent. Un premier lancement integration sans `RUN_PG_INTEGRATION=true` a ignore les 48 tests; il a ete relance avec le flag actif et n'est pas compte comme succes. La stack persistante locale est restee saine et intacte. Cela ne ferme ni la CI distante sans branche, ni le secret d'historique, ni les gates VM/operations/métier; production reste NO-GO.

Gate Compose : `docker compose --env-file .env.example config --quiet` passe pour la syntaxe; le template contient des placeholders et ne constitue pas une configuration de production. Le `.env` local ignore/retire de l'index est incomplet (MFA_ENCRYPTION_KEY absent), donc le Compose par defaut echoue sur cette variable requise; fournir des secrets d'exploitation complets, distincts et valides avant tout demarrage cible.

Gate packaging VM : Compose lie les ports a 127.0.0.1, construit les tags mutables `:local`, et la CI ne publie pas d'images. Avant exploitation, il faut choisir registre/digests, reverse proxy TLS/topologie, URL API navigateur/CORS, strategie de migration du volume persistant et TLS DB si la base est distante; voir le suivi de readiness et le backlog du 27 novembre.

Scan Gitleaks redacted : 33 commits rapportes, 6 findings; Git compte 2 commits sur master et 65 accessibles toutes refs, incluant refs internes. Deux findings JWT .env apparaissent dans c01e9ae (master) et cafe984 (snapshot agent); quatre sont des fixtures. Dry-run sur miroir temporaire : zero objet .env atteignable apres purge, sans toucher au checkout.

Le scan Gitleaks des seuls chemins de traçabilité/CI (`docs/`, `.github/`, `.env.example`) passe sans finding; il ne couvre ni le `.env` local ni l'ensemble du working tree. Le scan historique a identifié deux valeurs JWT à purger avant publication.

Requalification additionnelle du 27 novembre 2026 : `npm run check:no-ts` (96 fichiers), audit npm (0 vulnérabilité), build API/web, unitaires 83/83, web 7/7, E2E mock 2/2 et PostgreSQL 48/48 sur un conteneur jetable sans volume passent. Le conteneur et les credentials temporaires ont été supprimés. Les E2E PostgreSQL réels 2/2 sont ceux de la requalification précédente. Ces résultats locaux ne remplacent pas un run CI distant ni les gates Docker/VM et métier; production reste NO-GO.

Le scan Gitleaks redacted des fichiers de la copie de revue (environ 50,63 Mo, hors `.git`) remonte un seul finding `generic-api-key` sur le vecteur TOTP public de RFC 6238 dans un test; l'alerte reste visible et documentée, sans credential SIGASP confirmé. Ce scan ne vaut pas analyse exhaustive de l'historique.
