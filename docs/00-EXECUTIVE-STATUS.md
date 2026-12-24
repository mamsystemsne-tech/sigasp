# Statut exécutif — SIGASP V2

## Décision
Reconstruction indépendante de l'API source Fastify vers NestJS, en JavaScript CommonJS. Knex/PostgreSQL sont l'unique couche de persistance. Les huit domaines demandés restent le périmètre fonctionnel de référence.

**Portée du MVP :** l'API NestJS reste le socle métier. `apps/web` livre connexion/MFA, consultation et réception append-only des commandes Procurement, le répertoire fournisseurs, demandes/offres et factures. Stock permet la consultation et la gestion versionnée (création, modification et désactivation logique) des produits, entrepôts et emplacements sous permissions dédiées; le ledger de mouvements reste append-only. Transferts permet la création, l'exécution et l'annulation via les routes existantes, avec garde d'interface selon RBAC. Workflow expose les transitions des instances selon le graphe de définition et permissions. Lots permet creation et rappel sous permissions dediees. Finance permet la creation de budgets immuables; journaux et paiements restent consultatifs. Offline reste consultatif dans le Web. Le shell et le cadre d'accès Gull sont adaptés avec l'autorisation explicite du demandeur pour copier, transférer et modifier ses assets. L'adaptation ne signifie ni parité pixel par pixel ni parité avec les 49 modules source. Voir l'[évaluation UI/UX LIBRARY](roadmap/LIBRARY-WEB-UI-ASSESSMENT.md) et [ADR-0016](architecture/ADR-0016-web-api-session.md).

**État de livraison au 27 novembre 2026 : GO local du socle applicatif, NO-GO release et production.** Les 24 migrations actives, le build, 83 tests unitaires, 7 tests web, 2 E2E mock, 48 tests PostgreSQL d’intégration, 2 E2E PostgreSQL réels, `check:no-ts`, l’audit npm et actionlint passent selon la requalification documentée. Les quatre images finales API, migrator, web et PostgreSQL ont zéro finding Trivy CRITICAL/HIGH dans le scan documenté; le replay local des images finales a appliqué les migrations et obtenu HTTP 200 sur `/api/v1/health`. La branche distante `master` est joignable et son SHA correspond au HEAD local (`20d2f8fcd639cc3b8eac5e3c6452597cac091424`). La dernière CI publique connue, lancée le 1er décembre 2026 sur ce SHA, échoue à l’étape « Remove temporary image archives » après les scans d’images; les étapes PostgreSQL, tests et restore sont ignorées. L’API GitHub renvoie 403 pour le journal détaillé; cause exacte non confirmée. Le nettoyage Trivy local est non bloquant; publication et validation Linux restent a faire. Un JWT non-placeholder a été trouvé dans deux révisions historiques du `.env`; la copie de revue retire ce fichier de l’historique `master`, mais le dépôt source n’a pas été réécrit ni publié. Restauration production, RPO/RTO, secrets de production, domaine/TLS/proxy, observabilité, rollback, responsabilités d’exploitation et arbitrages métier restent non vérifiés ou à approuver. Voir le [rapport de readiness](roadmap/PRODUCTION-READINESS-2026-11-26.md) et le [rapport V2.8](roadmap/V28-CERTIFICATION-REPORT.md).

**Mise à jour de qualification locale au 3 décembre 2026 :** le répertoire Web fournisseurs est en lecture seule sous `procurement:read`; l'historique des réceptions est paginé par commande sous `procurement:receipts:read`; Stock consulte entrepôts et emplacements sous `stock:read`; Auth consulte la politique MFA sous `auth:mfa:manage`, les métadonnées paginées des clés API sous `api-keys:manage`, la file de demandes de récupération MFA sous `users:mfa:recover` et le principal courant sous `auth:read`, sans révéler de jeton ni ajouter d'action de mutation. Une page vérifie manuellement l'état public API/PostgreSQL via `GET /health`, sans Bearer ni polling; une réponse 503 affiche une alerte explicite sans conserver un état sain périmé. À 320 px, les E2E vérifient navigation, absence de débordement, contraste ciblé, focus clavier, défilement Finance et soumission mockée d'une réception mobile. Les tableaux Web sont vérifiés pour leur défilement confiné à 320 px et leur structure accessible (légende et en-têtes de colonnes `scope="col"`). Un contrôle additionnel valide le shell autour des points de rupture 640/900 px (640, 641, 900 et 901), la visibilité de la navigation et l'absence de débordement horizontal. Requalification locale : `npm run test:web` 25/25, `npm run test:e2e:web` 30/30 (mock, build standalone), `npm run build`, `npm run check:no-ts` et `git diff --check` passent. Le shell n'affiche plus les entrées Notifications et Paramètres sans implémentation; l'E2E vérifie leur absence, sans modification d'API. Les 6 E2E réels PostgreSQL 16 ont été exécutés avec succès (6/6) contre une base Docker sans volume, supprimée par le runner; le compose local passe `docker compose config --quiet`; `npm audit --omit=dev` compte zéro vulnérabilité sur les dépendances de production. L’audit npm de production ne qualifie pas les dépendances de développement. Les assertions DOM ne constituent pas une revue lecteur d'écran ou un audit WCAG complet; ces quatre largeurs ne valent pas une revue responsive exhaustive. La suite PostgreSQL d'intégration reste à 48/48 selon une exécution antérieure et n'a pas été rejouée dans cette session. `NEXT_PUBLIC_SIGASP_API_URL` utilise l'origine locale standard uniquement pour `next dev`; l'URL reste obligatoire hors développement. La racine `.env` du monorepo n'est pas chargée par Next lancé dans `apps/web`. Le NO-GO release/production reste inchangé.

## Livré dans cette version
- **Gates locaux finaux (4 décembre 2026) :** 32/32 E2E mock, 8/8 E2E navigateur/API/PostgreSQL réel, 50/50 tests PostgreSQL, 85/85 API unitaires, 27/27 Web; build et garde JS/CommonJS réussis; `npm audit` 0 vulnérabilité. Le dernier run public connu (1er décembre, SHA `20d2f8f`) échoue à `Remove temporary image archives`; les détails de logs répondent 403 et ce SHA précède les changements locaux. Le NO-GO production reste en place.
- Web increments (4 decembre) : Transferts create/execute/cancel; Workflow transitions; Lots create/recall; Finance budget creation. Qualification reelle : PostgreSQL 16, 26 migrations, E2E navigateur/API 12/12 incluant ces quatre commandes; Web 31/31, API unit 85/85, E2E mock 34/34, check:no-ts, npm audit 0; archive rebuild/verifiee. Conteneur et volume anonyme jetables supprimes.
- Note de chronologie : les descriptions Web historiques ci-dessous précèdent les addenda CRUD fournisseur et Stock plus récents.
- **Tranche fournisseur CRUD (3 décembre 2026) :** migration forward-only `202612030001`; création existante, PATCH avec contrôle optimiste de version, désactivation logique idempotente et permissions dédiées (`ORG_ADMIN`, `PROCUREMENT_MANAGER`). L'édition garde le code immuable; l'audit enregistre uniquement les noms de champs/version. Les offres et références historiques restent intactes. Formulaire Web construit depuis les composants SIGASP et le pattern `LayoutCard` adapté de `LIBRARY-v0.1.0`. Qualification locale : build, `check:no-ts`, unitaires 85/85, Web 26/26, E2E mock 31/31, 25 migrations sur PostgreSQL 16 jetable, intégration 49/49, E2E réel 7/7 (dont modification/désactivation et conservation d'offre), `npm audit --omit=dev` 0 vulnérabilité, `git diff --check` propre. Le NO-GO production demeure : CI distante, validation VM/TLS/secrets, sauvegarde/restauration/RPO/RTO, observabilité et clôture des autres actions CRUD/action métier restent à traiter.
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
- Web MVP `apps/web` : client API Bearer à jetons volatils, connexion et enrôlement MFA, liste/détail des commandes, réception partielle idempotente et consultations Stock (catalogue/solde/journal), Transferts (liste/détail/lignes), Workflow (définitions/échéances/historique), Lots (liste/soldes), Finance (comptes/budgets/journaux/paiements) et Offline (terminaux visibles/outbox non acquittée). Les pages et sections sont conditionnées par leurs permissions UI; l'API reste seule autorité RBAC/tenant. Lors de cette première livraison, aucun PATCH/DELETE ni mutation Finance, synchronisation ou acquittement Offline n’était exposé; les addenda fournisseur et Stock ci-dessus consignent les extensions ultérieures de route, OpenAPI et schéma. Aucun code LIBRARY ni parcours métier source n’est importé.
- Extension Web Procurement : liste des factures fournisseurs filtrable par commande et statut, détails de lignes et comparaison des prix sous `procurement:invoices:read`; lecture seule, sans création ni acceptation d'écart. Les décimales restent celles des chaînes de réponse API. Les routes GET et leurs contrats OpenAPI préexistants sont réutilisés, sans migration ni schéma.
- Extension Web Procurement : liste filtrable des demandes d'achat, détail des lignes et comparaison des offres sous `procurement:read`; lecture seule, sans création de demande, dépôt ou attribution d'offre. Les montants restent ceux renvoyés par PostgreSQL; les routes GET existantes sont réutilisées sans migration ni schéma.
- Modules de domaine enregistrés : Stock, Transferts, Workflow, Procurement, Lots, Finance, Triangulation, Offline.
- Docker Compose PostgreSQL/API/web; images API, migration et Next standalone non-root; scripts racine de démarrage/build des deux workspaces.
- Garde-fous de configuration production : secrets runtime/migrator/JWT robustes et distincts, placeholders refusés; l'initialisation des nouveaux volumes vérifie les secrets des rôles DB.
- Migrations PostgreSQL : les catalogues tenants/RBAC sont en lecture seule pour runtime, l'état des migrations lui est inaccessible et l'audit ne peut être modifié/supprimé par runtime.
- Dossier de conception, inventaire source, cartographie migrations, risques, backlog et agents.

## Non livré / non certifié
Les 49 modules source Fastify ne sont pas encore tous portés fonctionnellement. Les migrations historiques n'ont pas été rejouées. La baseline canonique V22 approuvée décrit uniquement les 48 tables réellement créées par les migrations cibles; elle ne constitue pas le modèle métier complet des 49 modules source ni une preuve de parité. Restent à livrer ou valider : vérification d'identité hors bande, récupération autonome (distribution automatisée et vérification opérateur), gestion exhaustive du RBAC, gestion centralisée des secrets/rotations des clés API, calcul automatique des échéances, escalades et notifications Workflow, budgets Procurement, RLS des domaines non livrés, couverture Web complète et mutations des domaines métier non encore livrées, parcours métier Trois-Voies (Triangulation), mutations Offline et réplication générale avec versions/tombstones métier, CORS/RBAC dans l'environnement cible, accessibilité complète, compatibilité de la CSP nonce et revue XSS dans l'environnement cible, charge SSR et politique CDN/reverse proxy, extension du catalogue MSI et des unités/conversions, seuils de stock, inventaire physique, expédition/réception différée et stock en transit, rapprochement historique des réceptions Procurement, ajustements/éliminations de stock, chaîne du froid, FX, clôture comptable, rapprochement bancaire et intégration des budgets/paiements Procurement.

La documentation OpenAPI couvre les 87 opérations actuellement exposées, pas les routes hypothétiques des domaines non portés. Le dictionnaire et l'ERD décrivent le schéma V22 observé et le delta V23, sans validation métier complète; l'UI n'ajoute aucun objet de données ni contrat API. Le parcours Procurement→Stock/Lots borné par ADR-0015 est implémenté et testé sur PostgreSQL jetable; les E2E réels couvrent la réception et son historique, les GET fournisseurs, demandes/offres et factures Procurement, le refus RBAC Procurement, les lectures Stock/Transferts/Lots sous `STOCK_VIEWER`, la consultation Workflow, Finance sous `FINANCE_VIEWER` et les GET Offline des appareils/outbox sous `ORG_ADMIN`, sans remplacer les tests HTTP/RBAC exhaustifs du backend ni le backfill des anciennes réceptions. Au 2 décembre, les vérifications Web passent 17/17 tests Node, 13/13 E2E mock et 3/3 E2E réels NestJS/PostgreSQL jetable; la suite PostgreSQL passe 48/48. Les montants Finance sont rendus depuis les chaînes décimales de l'API sans calcul côté navigateur. Les écrans Offline ne synchronisent ni ne révoquent les appareils et n'acquittent aucun événement. Les contrôles responsive ne constituent pas une certification d'accessibilité. Les procédures de transition des rôles et de sauvegarde/restauration sont documentées, mais leur exécution en production, les objectifs RPO/RTO et la stratégie de rétention restent à approuver par environnement. Les décisions d'architecture approuvées sont consignées dans les ADR-0001 à ADR-0017; les arbitrages métier ouverts ne doivent donner lieu à des contrats ou ADR qu'après validation.

Sous délégation explicite, l'ADR-0014 fixe un environnement de qualification local jetable (PostgreSQL 16 et conteneurs isolés, sans données de production) et un plancher unit-only anti-régression de 32 % statements, 33 % lignes, 33 % branches et 21 % fonctions. Après l'ajout du parcours V23, 83 tests sur 12 fichiers mesurent 32,18 %, 33,08 %, 33,44 % et 21,42 % respectivement; les quatre planchers passent. Cette garde n'est ni un objectif de qualité métier ni un gate de production. La suite PostgreSQL a aussi passé 48 tests sur 10 fichiers après application des 24 migrations actives à un PostgreSQL 16 jetable.

Un dump custom a été restauré le 21 novembre sur PostgreSQL 16 jetable après les 24 migrations actives, dans `sigasp_restore` : 43 tables tenant-scoped avec RLS forcée, deux triggers d'audit et ACL runtime vérifiés (lecture `tenants` permise, lecture `knex_migrations` et écriture `tenants` refusées). Le conteneur sans volume persistant a été supprimé. Aucune sauvegarde ou restauration de production, chiffrement, rétention ni RPO/RTO n'a été exercé ou approuvé.

Le même jour, les images de production API et migration ont été reconstruites avec SBOM BuildKit depuis le checkout courant (digests locaux `sha256:2184d259…` et `sha256:ab684d7f…`, UID 65532). L'image migration a appliqué les 24 migrations au PostgreSQL jetable; l'API read-only/capacités retirées a répondu 200 au healthcheck (`database: up`). Le scan Trivy de ces deux nouvelles images n'a pas été réalisé, le téléchargement de la base échouant via les sources officielles testées.

Voir le [rapport V2.8 de certification](roadmap/V28-CERTIFICATION-REPORT.md) pour la matrice de preuves, le GO local/socle vérifié, le NO-GO production et les critères restants.

## Validation locale récente
Extension Web Stock en lecture seule vérifiée : `npm run test:web` passe 8/8, `npm run test:e2e:web` passe 4/4 et `npm run test:e2e:web:real` passe 2/2 contre PostgreSQL 16.16 temporaire après application des 24 migrations actives. Le rôle réel `STOCK_VIEWER` consulte catalogue, mouvements et solde, et reste refusé sur Procurement. Le conteneur temporaire n'a aucun volume persistant; le volume du MVP local est resté intact.

La livraison exécutable finale est `release/sigasp-platform-2.0.0.zip` avec le lanceur `START-MVP.bat`; l'extraction confirme `scripts/start-mvp.ps1` syntaxiquement valide, aucun fichier secret `.env`, aucune dépendance/cache/archive interne. L’extraction clean-room sur ports dynamiques a construit les quatre images, appliqué les 24 migrations, créé le seed/admin, démarré API/web/PostgreSQL, vérifié login `ORG_ADMIN` et web HTTP 200, puis supprimé conteneurs, réseau et volume temporaires. Le checksum actuel est référencé dans `release/sigasp-platform-2.0.0.zip.sha256.txt`. Cette archive est livrable localement mais ne vaut pas publication registre, CI distante ou GO production.
Une livraison Windows locale doit être lancée via `START-MVP.bat` ou `npm run mvp:start`. Le lanceur crée `.env.mvp.local` avec des secrets aléatoires, construit les images, lance un projet Compose isolé, applique explicitement les migrations, initialise `SIGASP-DEV` et bootstrappe au besoin l’administrateur local sans afficher le mot de passe. `npm run mvp:package` produit `release/sigasp-platform-2.0.0.zip`; l’archive exclut `.env`, les historiques de secrets, `node_modules`, `.next`, les tests, caches et logs. Ce livrable est exécutable localement mais ne vaut ni registre distant, ni CI, ni GO production.
Le 28 novembre 2026, `.env.mvp.local` autorise désormais les deux origines web locales `http://localhost:3001` et `http://127.0.0.1:3001`; l'API a été recréée uniquement. Les preflights des deux origines retournent 204 avec leur `Access-Control-Allow-Origin`, tandis que `evil.example` reste sans autorisation. Le login navigateur réel passe HTTP 200 sur les deux origines avec le shell visible et zéro erreur console. Ce changement concerne uniquement le fichier local ignoré par Git; la cible/les origines de production restent à approuver.
Le 28 novembre 2026, les routes protégées `/api/v1/auth/me`, `/api/v1/procurement/orders` et `/api/v1/stock/locations` retournent HTTP 401 sans Bearer. Le preflight CORS autorise `http://localhost:3001` et ne renvoie aucun `Access-Control-Allow-Origin` pour `http://evil.example`. Les en-têtes web live vérifient CSP nonce, `DENY`, `nosniff`, `Referrer-Policy` et `Permissions-Policy`; aucun `Set-Cookie` n'est présent dans la réponse d'accueil.
Le 28 novembre 2026, le compte local `ORG_ADMIN` a été vérifié contre les API Procurement/Stock: 44 permissions, 0 commande et 0 emplacement dans le tenant neuf. Le navigateur affiche l'état vide `Aucune commande à afficher` avec sa description, sans erreur console. Aucun fournisseur, offre, commande, réception ou emplacement synthétique n'a été créé dans le volume persistant.
Le 28 novembre 2026, le navigateur réel confirme aussi le cycle de session du MVP: login HTTP 200, logout immédiat vers le formulaire, rechargement retournant au formulaire sans session mémorisée, zéro clé dans `localStorage`/`sessionStorage` et zéro erreur console. Cette preuve couvre la volatilité des jetons dans l'onglet, pas la révocation distante, la réplication ni un stockage sécurisé multi-instance.
Le 28 novembre 2026, le navigateur réel a réussi la connexion locale du compte `admin@sigasp.local` avec l'origine autorisée `http://localhost:3001` : login HTTP 200, accès au shell `Réceptions de commandes`, e-mail du compte visible dans le menu et zéro erreur console. Un premier essai sur `http://127.0.0.1:3001` a été refusé par CORS, comme prévu tant que `CORS_ORIGINS` ne contient pas explicitement cette seconde origine; cet échec ne remet pas en cause l'origine `localhost` documentée. Le script temporaire Playwright a été supprimé.
Le 1er décembre 2026, `npm run test:e2e:web` se termine naturellement sous Windows avec le code 0 : 2 scénarios passés, 0 échoué et 0 ignoré. Cette exécution ferme le blocage local de fin de processus Playwright; elle ne constitue pas un run CI distant.
Le 1er décembre 2026, le scanner Trivy épinglé analyse les quatre images CI locales API, migrator, web et PostgreSQL avec le code 0 et aucun finding CRITICAL/HIGH sous `--ignore-unfixed`. Les digests exacts et la portée sont consignés dans le [rapport de readiness](roadmap/PRODUCTION-READINESS-2026-11-26.md). Cela ne remplace pas la CI distante ni le scan des images effectivement promues; release/production restent NO-GO.
Mise à jour du 1er décembre 2026 : la branche `master` et un premier run GitHub Actions sont visibles. Les builds, smokes et scan Trivy distant passent; le job échoue au nettoyage du cache, car le scanner root a créé des fichiers que le runner ne peut supprimer sans privilège. Les tests ultérieurs sont ignorés. Le commit `env-restore` supprime `.env` de l’arbre courant; le fichier local restauré est ignoré par Git et `.env.mvp.local` n’est pas dans ce commit. L’historique conserve néanmoins l’ancien JWT non-placeholder déjà signalé; le révoquer reste nécessaire. Le correctif CI est local et non poussé; aucune réécriture distante n’a été faite.
Le 27 novembre 2026, le compte administrateur local du tenant `SIGASP-DEV` a été créé via le bootstrap documenté `npm run auth:bootstrap`, puis vérifié par un login réel contre l'API isolée. La base contient exactement un tenant, un utilisateur et le rôle `ORG_ADMIN`. L'identifiant local est `admin@sigasp.local`; le mot de passe aléatoire n'est conservé que dans `.env.mvp.local`, fichier déjà exclu de Git, sous `LOCAL_ADMIN_PASSWORD`. Les tentatives temporaires de bootstrap sont retirées du fichier. API, web, PostgreSQL restent sains; les endpoints répondent HTTP 200. Ce compte est strictement local au volume `sigasp-mvp-local` et ne doit pas être repris comme identifiant de production.

Extension Web factures fournisseurs : `npm run test:web` passe 14/14, `npm run test:e2e:web` 10/10, `npm run test:e2e:web:real` 3/3 après application explicite des 24 migrations actives sur PostgreSQL 16 jetable, `npm run build` et `npm run check:no-ts` passent. Le scénario réel crée une facture synthétique via l'API admin puis vérifie la liste filtrée et le détail depuis le navigateur en GET seulement; `STOCK_VIEWER` sans `procurement:invoices:read` ne voit pas le lien et ne déclenche pas de lecture facture. Le conteneur PostgreSQL et son volume temporaire ont été supprimés; la stack locale persistante est restée intacte. Aucune route, migration ou entité de schéma n'a été ajoutée; NO-GO release/production inchangé.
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

Après la documentation de `GET /health`, le contrat OpenAPI couvre les 87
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

### Mise à jour Web locale — 1er décembre 2026

L'E2E mock `npm run test:e2e:web` passe 3/3 après ajout de vérifications du
contraste des indicateurs de focus clavier. Le navigateur avait mesuré le
contour global à 2,91:1 sur le canevas et identifié l'outline supprimé du
champ de recherche; le token est maintenant `#4d7c0f` et le conteneur de
recherche expose un anneau inset `:focus-within`. Les indicateurs testés
atteignent au moins 3:1. `npm run check:no-ts` et `git diff --check` passent.
Les erreurs de connexion utilisent le rôle `alert` et les succès le rôle
`status`, sans `aria-live` explicite redondant.
La revue WCAG complète, les lecteurs d'écran, et les gates CORS/TLS/SSR de
l'environnement cible restent ouverts; NO-GO production inchangé.
L'écran Transferts permet maintenant aux rôles autorisés de créer une demande,
puis de confirmer son exécution atomique ou son annulation via les routes POST
existantes; le serveur reste l'autorité sur l'idempotence, les soldes, le workflow
et les transitions. Workflow propose les transitions au détail d'instance selon le graphe,
les permissions, l'affectation et la séparation des tâches; les formulaires de définition,
création d'instance, affectation et délégation restent absents.
Lots, Finance et Offline restent consultatifs et utilisent uniquement les routes GET existantes sous les permissions dédiées. Lots filtre
par produit, statut et expiration et consulte le solde tenant ou localisé;
Finance expose les comptes, budgets, journaux et paiements avec leurs filtres
et détails, sans calcul de montants ni mutation comptable dans le navigateur.
Offline expose les terminaux visibles et les résultats non acquittés de l'outbox
des terminaux propres au compte; aucune synchronisation, révocation ou
acquittement n'est déclenché depuis le Web. Aucun rappel/création de lot,
affectation, délégation ou paiement n'est déclenché par le Web.
3 E2E réels sur PostgreSQL jetable; `STOCK_VIEWER` consulte les lots,
`FINANCE_VIEWER` consulte les quatre ressources Finance et leurs détails, et
les lectures Offline sont vérifiées avec un administrateur réel.
`npm run build` et `npm run check:no-ts` passent. Aucun changement de route,
contrat OpenAPI ou schéma n'est introduit; le NO-GO release/production reste
inchangé.

### Qualification UI consolidee - 4 decembre 2026

Sur PostgreSQL 16 jetable, 26 migrations, les E2E navigateur/API reels passent 13/13. La suite couvre la creation Web d'une demande Procurement liee a un produit et le refus 403 d'un role sans `procurement:requests:create`, avec les commandes Lot, Transfert, Finance et Workflow. Integration PostgreSQL 50/50; API unitaires 85/85; Web 32/32; E2E mock 36/36; build, `check:no-ts`, `npm audit --audit-level=low` (0 vulnerabilite), et `git diff --check` passent. Aucun schema, contrat API ou migration n'a change pour cette tranche. CI distante, TLS/CORS, sauvegarde/restauration et exploitation VM restent a qualifier; NO-GO production maintenu.


## Qualification Web Procurement - depot d'offres (4 decembre 2026)

Le depot d'une offre fournisseur est disponible dans le detail d'une demande ouverte avec permission serveur. Aucun endpoint ni schema n'a change. `npm run test:web` : 33/33; `npm run test:e2e:web` : 36/36; `npm run test:unit` : 85/85; `npm run build`, `npm run check:no-ts`, `npm audit --audit-level=low` (0 vulnerabilite) et `git diff --check` passent. L'E2E PostgreSQL reel a expire sur un fournisseur de fixture inactif; le setup a ete corrige mais non requalifie car Docker n'est pas demarre. Statut release/production : NO-GO; aucun gate de production ou CI distante n'est prouve par cette execution.


## Requalification Web Procurement - offre et attribution (6 decembre 2026)

Deposer une offre et l'attribuer sont maintenant disponibles dans le detail d'une demande pour les permissions appropriees. L'attribution exige une confirmation, cree la commande par le service existant et s'appuie sur le controle serveur d'approbation si un Workflow est lie. Tests: E2E PostgreSQL reel 13/13 (PostgreSQL 16, 26 migrations, base vierge), integration 50/50 (base vierge), Web 34/34, E2E mock 36/36, API unit 85/85, build, check:no-ts, npm audit (0 vulnerabilite), git diff --check. Le NO-GO production demeure: CI distante, deploiement VM, TLS/CORS, restauration/rollback, RPO/RTO, secrets et approbations d'exploitation sont a fermer.

## Etat du remote - 6 decembre 2026

Le remote `origin` expose `master` et son commit est le commit de base du checkout. Les modifications locales du MVP ne sont ni commitees ni publiees; la CI GitHub de ces changements n'a donc pas ete executee. L'absence historique de branche distante est supersedee. Ne pas presenter la qualification locale comme un run CI distant.

## Qualification Web Finance - paiements immuables (6 decembre 2026)

Le Web propose la creation d'un paiement et sa contre-ecriture depuis le detail Finance. Les montants restent des chaines decimales; le formulaire limite les comptes selon le sens du paiement, propose un budget de depense optionnel et envoie une cle d'idempotence. La contre-ecriture exige date, motif et confirmation, et n'est proposee que pour un paiement comptabilise avec `finance:payments:reverse`. Les routes API existantes sont reutilisees; aucune migration n'est ajoutee. Le schema `active` accepte desormais les valeurs booleennes et textuelles de query avant validation Zod, sans changer OpenAPI.

Preuves locales du 6 decembre : `npm run test:e2e:web:real` 14/14 sur PostgreSQL 16/26 migrations (paiement puis contre-ecriture, filtre comptes actif/inactif); `npm run test:e2e:web` 37/37; `npm run test:web` 35/35; `npm run test:unit` 85/85; `npm run build`, `npm run check:no-ts` passent. `npm audit --audit-level=low` et `git diff --check` a relancer pour cette consolidation. La tentative `npm run test:integration` n'est pas qualifiante : l'initialisation du conteneur temporaire n'a pas reproduit les grants/seeds du runner (17 echecs, 12 passes, 21 ignores); ne pas la presenter comme succes. Une execution anterieure a passe 50/50 sur base jetable configuree. Aucun statut CI distante n'est disponible pour les changements locaux.

Le NO-GO production demeure : CI distante, configuration/release VM, TLS/CORS production, sauvegarde-restauration et rollback, RPO/RTO, secrets et exploitation restent a prouver.


## Qualification Web Workflow et ecritures Finance - 6 decembre 2026

Le Web expose les commandes Workflow deja offertes par l'API : creation d'une definition immuable, creation directe d'instance autorisee, affectation/reaffectation avec echeance optionnelle, delegation conservant l'echeance et transitions existantes. Les verifications d'eligibilite, de permission, de separation des taches et les contraintes de creation atomique restent dans l'API. Les responsables sont saisis par UUID car aucune route tenant-scoped de recherche de candidats n'existe encore; c'est une limite UX tracee.

## Qualification Offline Web - 6 decembre 2026

Les commandes Offline Web enregistrent un terminal, permettent sa revocation apres confirmation et acquittent les evenements affiches jusqu'au dernier ID charge apres confirmation. Aucun contrat API, OpenAPI ou schema de donnees n'a ete modifie. Contrat client Web 37/37, E2E cible 1/1, build, check:no-ts et diff check passent. La suite mock complete reste a rerun apres correction de son assertion EmptyState. La synchronisation en lot des operations metier et l'E2E navigateur PostgreSQL reel restent ouverts; le statut release/production reste NO-GO.

Requalification finale Offline (6 decembre): Web 37/37, E2E mock complet 39/39, build, check:no-ts, npm audit 0 finding, diff check et reconstruction du ZIP passes. L'E2E navigateur PostgreSQL de l'enregistrement/revocation/acquittement n'a pas ete execute; la note precedente sur la suite mock restant a rerun est supersedee.

Finance propose la creation d'un compte comptable immuable et la comptabilisation d'ecritures. Le formulaire compare les lignes en centimes BigInt, envoie les montants comme chaines et renouvelle la cle d'idempotence quand le contenu change. Routes existantes, aucune migration. E2E mock cible Workflow 1/1, Finance 1/1; suite mock complete 39/39; tests Web 37/37; API unit 85/85; build, check:no-ts, npm audit (0) et git diff --check passent. Aucune preuve E2E PostgreSQL navigateur pour les mutations Workflow/compte/journal de cette tranche. Production reste NO-GO.

## Procurement - acceptation d'ecart facture Web (6 decembre 2026)
L'interface expose le POST d'acceptation existant si l'exception reste pending, que le Workflow lie est approuve et que l'utilisateur possede la permission dediee; une confirmation est requise. Tests cible E2E 1/1, Web 37/37, build et check:no-ts passes. E2E reel PostgreSQL non execute; statut production NO-GO inchange.

## Stock - ecriture de mouvement Web (6 decembre 2026)
Le Web peut enregistrer une entree/sortie idempotente avec produit, emplacement facultatif, lot selon le suivi produit, quantite entiere et motif. Le serveur controle le stock et la concurrence. E2E mock cible 1/1, Web 38/38, build et check:no-ts passent. Qualification PostgreSQL navigateur encore ouverte; production NO-GO.

Requalification finale combinee au 6 decembre 2026 : `npm run test:e2e:web` 41/41; `npm run test:web` 38/38; `npm run build` passe (98 fichiers API JavaScript controles et Next production compile); `npm run check:no-ts` passe; `npm audit --audit-level=low` trouve 0 vulnerabilite; `git diff --check` passe. Le ZIP a ete reconstruit apres les ajouts. Les tests des nouvelles mutations restent mockes; aucun E2E PostgreSQL reel n'a valide les mutations stock mouvement, acceptation facture, stock masters, Workflow definition/assignment, Finance compte/journal, Offline registration/revocation/ack dans cette derniere tranche.

Precision de perimetre: les nouvelles actions livre̝es dans cette tranche (mouvement Stock et acceptation d'ecart de facture) ont ete verifiees en E2E mock; ces deux parcours precis restent sans qualification navigateur PostgreSQL. Les operations fournisseurs/Stock master deja couvertes par des runs anterieurs conservent leurs preuves datees distinctement.

## Auth Web - cles API (6 decembre 2026)
La creation et la revocation ont ete ajoutees sur les routes existantes avec step-up conforme: scopes bornes aux permissions utilisateur, mot de passe courant+MFA et confirmation de revoke. Le bearer secret n'est montre qu'une fois et reste uniquement en memoire. E2E mock cible 1/1 et tests Web 39/39. PostgreSQL reel et CI distante restent a qualifier.

Qualification finale Auth API Keys Web — 6 décembre 2026 : `npm run test:web` 39/39; `npm run test:e2e:web` 42/42 (après correction d'une ancienne assertion qui interdisait les actions désormais autorisées); `npm run test:unit` 85/85; `npm run build`, `npm run check:no-ts`, `npm audit --audit-level=low` (0 vulnérabilité), `git diff --check` et `npm run package:zip` passent. L'archive contient les formulaires et ADR, 397 entrées, et exclut les `.env` secrets. Aucun E2E PostgreSQL réel des commandes API Keys ni statut CI distant pour les changements locaux.

## Web Procurement - création de facture fournisseur (13 décembre 2026)
Le formulaire construit avec `LibraryFormPanel` consomme `POST /procurement/invoices` déjà existant. Il charge les commandes et lignes avec les routes GET autorisées, conserve les valeurs de quantité/prix en chaînes décimales, permet de choisir un Workflow `SUPPLIER_INVOICE` seulement si `workflow:read` est disponible et garde une clé idempotente stable entre tentatives identiques. Le serveur conserve la validation des quantités réceptionnées, du rapprochement prix/quantité et la création transactionnelle de l'instance d'approbation. E2E ciblé 1/1, suite mock 43/43, suite Web 39/39, API unit 85/85, build, check:no-ts et audit npm 0 vulnérabilité passent. E2E navigateur/PostgreSQL réel et CI distante restent à qualifier.

État CI distante vérifié le 13 décembre 2026 via l'API GitHub en lecture seule : les trois exécutions récentes configurées ne sont pas exposées; une seule exécution est retournée, `CI`/push sur `master`, SHA `20d2f8fcd639cc3b8eac5e3c6452597cac091424`, terminée en échec le 1 décembre 2026. Elle ne valide pas l'arbre courant (modifications locales non publiées). [Run CI connu](https://github.com/mamsystemsne-tech/sigasp/actions/runs/46545247392). Aucune CI des changements présents n'est donc prouvée.

## Auth Web - provisionnement utilisateur (13 décembre 2026)
Le Web offre un formulaire `users:create` adapté des champs et panneaux LIBRARY, utilisant `POST /auth/users` existant. Il n'expose que les sept rôles autorisés par le schéma; confirme le mot de passe initial sans le transmettre en cas de mismatch; vide les champs après création puis affiche le mot de passe une fois en mémoire pour sa remise hors bande, avec effacement explicite, après 60 secondes ou à la navigation. L'API renvoie uniquement la ressource utilisateur et le rôle, sans mot de passe. Aucun courriel d'invitation n'est implémenté. E2E mock complet 45/45; suite Web 40/40; API unit 85/85; build, check:no-ts et audit npm 0. Répertoire utilisateurs et E2E PostgreSQL navigateur restent ouverts.

### 13 d�cembre 2026 � r�pertoire utilisateurs Web/API
- Ajout propos� et impl�ment� de `GET /api/v1/auth/users`, autoris� par `users:read`, avec recherche, filtre actif, pagination (1�100), tri stable et snapshot tenant-scoped.
- R�ponse limit�e aux m�tadonn�es (id, e-mail, nom, �tat, date de cr�ation, r�les). Aucun hash, secret de session, permission ou facteur MFA n�est s�lectionn�.
- Le Web ajoute un r�pertoire bas� sur les composants partag�s SIGASP/LIBRARY; navigation et �cran sont masqu�s sans `users:read`. Aucun changement de sch�ma/migration.
- Contrat OpenAPI et test d�int�gration PostgreSQL ajout�s. R�sultats PostgreSQL restent non v�rifi�s tant que `RUN_PG_INTEGRATION=true` n�a pas �t� ex�cut� sur une base jetable.

**Qualification du r�pertoire utilisateurs (13 d�cembre 2026) :** `npm run build` passe (API 98 fichiers JS sans erreur; Next production compile), `npm run test:unit` 85/85, `npm run test:web` 41/41, suite E2E mock 45/45 et E2E cibl� r�pertoire 1/1; `check:no-ts`, `npm audit --audit-level=low` (0 vuln�rabilit�), `docker compose build api web migrate`, `docker compose config --quiet`, `git diff --check` et reconstruction du ZIP passent. Les tests PostgreSQL n'ont pas �t� ex�cut�s dans cette qualification; la r�gression d'int�gration ajout�e est donc non v�rifi�e sur moteur r�el. Aucun d�ploiement n'a �t� effectu�. La production reste NO-GO jusqu'� validation PostgreSQL jetable, CI distante du nouvel �tat, et pr�requis d'exploitation/environnement document�s dans le readiness.

**Qualification additionnelle � PostgreSQL et E2E r�el (13 d�cembre 2026) :** apr�s ajout du r�pertoire Auth, `npm run test:integration` passe **10 fichiers, 50/50** sur PostgreSQL 16 �ph�m�re avec r�les s�par�s et sans volume. `npm run test:e2e:web:real` passe **15/15** apr�s application explicite des **26 migrations** sur une base �ph�m�re; le cas ajout� v�rifie le r�pertoire r�el, ses r�les, le filtre et l�absence de `password_hash`. La premi�re ex�cution a expos� un d�faut de revalidation du filtre bool�en (`isActive`) ainsi que des s�lecteurs E2E trop larges; les deux sont corrig�s et les suites r�elles compl�tes repassent. Le conteneur E2E est supprim� par le runner; aucune base locale persistante n�a �t� utilis�e. Le GO local est renforc�; CI distante, cibles VM/TLS, sauvegarde/restauration et exploitation restent � valider.

## Addendum de suivi - Offline batch sync (13 decembre 2026)
L'interface Web propose maintenant la soumission de lots Offline via le contrat API existant, avec brouillon garde en memoire, validation locale des UUID/terminal/permissions/sequences contigues et reprise du meme lot. La liste GET devices expose lastReservedSequence (colonne deja presente, sans migration). Qualification de cette tranche: build et unitaires API 85/85 passent; check:no-ts passe. La suite E2E mock est en cours; l'integration PostgreSQL ciblee et E2E navigateur/PostgreSQL restent a rejouer apres modification. Cette tranche ne clot pas le NO-GO production: CI distante sur le SHA livre, configuration VM, domaine/TLS, secrets, sauvegarde/restauration, observabilite et operations restent a qualifier.
Qualification actualisee du formulaire Offline (13 decembre 2026): `npm run build` passe (98 fichiers API JavaScript verifies et build Next compile); `npm run check:no-ts` passe; `npm run test:unit` 85/85; `npm run test:web` 41/41; `npm run test:e2e:web` 47/47 (mock navigateur); `npm run test:integration` 50/50 contre PostgreSQL 16 jetable; `npm audit --audit-level=low` 0 vulnerabilite; `npm run package:zip` passe; `git diff --check` code retour 0 avec seuls avertissements Git LF/CRLF. L'E2E navigateur/PostgreSQL reel 15/15 concerne le code qualifie avant cette tranche; aucun E2E reel n'a ete execute pour le formulaire batch lui-meme. La CI distante n'a pas ete executee sur ces changements. L'etat NO-GO release/production demeure.
## Qualification finale Offline batch - mise a jour (13 decembre 2026)
Le parcours UI batch a maintenant egalement passe dans le runner navigateur/API/PostgreSQL reel: `npm run test:e2e:web:real` 16/16 avec PostgreSQL 16 jetable et 26 migrations; le terminal enregistre a synchronise un mouvement Stock et a recu un resultat `applied`. La qualification locale combinee reste: build, `check:no-ts`, unitaires API 85/85, Web 41/41, E2E mock 47/47, integration PostgreSQL 50/50, E2E reel 16/16, audit npm 0 vuln., packaging ZIP et diff check passent. Le NO-GO production reste en vigueur pour CI distante du SHA courant, rotation/nettoyage historique des secrets, VM/domain/TLS, restauration/RPO/RTO, observabilite, rollback et approbation des responsables operationnels.
Packaging et images (13 decembre 2026): `docker compose config --quiet` et `docker compose build api web migrate` passent apres le formulaire Offline; l'archive `release/sigasp-platform-2.0.0.zip` contient 401 entrees, inclut le nouveau formulaire et `.env.example`, et exclut le `.env` racine. Aucun scan Trivy ni lancement du compose n'a ete effectue apres ces changements.
## Remediation du gate Trivy - 15 decembre 2026
La CI du commit `eebbcfcebf4e5c54860f925610de05fcc4c3c4ca` a passe npm audit, builds images et smoke test Web, puis echoue a l'etape Trivy avant les tests PostgreSQL. La reproduction locale Trivy sur l'image API precedente a identifie trois findings HIGH corrigibles: `CVE-2026-136270` (glibc), `CVE-2026-107494` et `CVE-2026-124709` (OpenSSL). L'image API precedente utilisait Distroless digest `c73ddeb03e1dc2d579aa111c83d6699c6b8b487e35c0c631d4a3a20229fc25ee`; le Dockerfile API et Web pointe maintenant vers le digest Distroless plus recent `985b7a195968208e02e7af9713e0941b395b71a0cc861f218991076a73a28533`. Les trois images se reconstruisent localement; le verdict Trivy sur ce nouveau digest reste a confirmer par la CI. Le cache/base Trivy de 148 MiB ne s'est pas telecharge de facon exploitable localement et aucune conclusion de scan n'est revendiquee pour la nouvelle image.
**Suivi CI du 15 decembre 2026 :** commit `5995c17` corrige les trois findings HIGH Debian de l'image Distroless; le run GitHub confirme que API/migrator/Web passent leur scan. PostgreSQL reste bloque par 7 findings HIGH Alpine (BusyBox r31, OpenSSL 3.5.9-r0). Correctif de versions epinglees dans `docker/postgres/Dockerfile`; construction locale bloquee par l'acces BuildKit aux depots Alpine, en attente du verdict CI. Les tests en aval du scan ont ete ignores. Le gate release reste NO-GO.

**Correctif restauration CI (15 decembre 2026) :** le run `c012c47` a passe le scan Trivy (toutes images), tests API/Web, Playwright, migrations, tests PostgreSQL 50/50 et E2E navigateur reel 16/16; seule la restauration du dump a echoue car `pg_restore` du runner etait plus recent que PostgreSQL 16 et emettait `SET transaction_timeout`. Le workflow utilise maintenant `pg_dump`, `createdb` et `pg_restore` depuis le conteneur PostgreSQL epingle, pour aligner la version client. Ce correctif attend un nouveau run; le gate release reste NO-GO jusque-la.

**Resultat CI `9462615` :** le dump et le `pg_restore` dans le conteneur PostgreSQL 16 ont reussi; les assertions suivantes ont echoue car le mot de passe n'etait pas exporte pour `psql` runner (`fe_sendauth: no password supplied`). L'export est retabli dans le workflow; nouveau run requis. Les scans Trivy, tests unitaires/Web/Playwright, migrations, integration PostgreSQL et E2E reel ont tous passe sur ce SHA.

**CI GitHub verte - 15 decembre 2026 :** workflow `validate` termine avec succès sur `67a420e46317e0d38ed1c4416c396699f2a3db62` ([run 49664197171](https://github.com/mamsystemsne-tech/sigasp/actions/runs/49664197171)). Les 36 étapes sont toutes réussies : audit npm, builds et vérifications API/migrator/Web/PostgreSQL, scan Trivy CRITICAL/HIGH, garde JS uniquement, tests unitaires, Web et Playwright, migrations PostgreSQL, smoke HTTP, intégration PostgreSQL, E2E navigateur réel, dump, restauration isolée, assertions migrations/RLS/triggers audit et privilèges runtime. Le statut CI du dépôt est désormais vert à ce SHA. Cela qualifie le pipeline et le MVP testé; cela ne prouve pas encore la configuration d'une VM de production, DNS/TLS, secrets dédiés/rotation historique, sauvegarde restaurée en environnement cible, RPO/RTO, supervision/alerting, rollback ni approbation d'exploitation. Le GO production reste conditionné à ces preuves opérationnelles.

Qualification environnement local isole - 16 decembre 2026: `npm run mvp:start -- -ProjectName sigasp-mvp-recovery` a construit et demarre PostgreSQL/API/web sur les ports locaux 55432/30010/30011, sans toucher au volume Compose historique. Les 26 migrations et un seed ont reussi; l'administrateur `admin@sigasp.local` a ete cree. Les trois services etaient healthy; `/api/v1/health` renvoyait `status=ok,database=up`, le Web repondait HTTP 200, login et `/auth/me` reussissaient puis logout revoquait la session. `npm run build`, `npm run check:no-ts` et `npm run test:unit` passaient (98 fichiers API JS controles, Next compile, 85/85 unitaires); `docker compose config --quiet` passait. L'image PostgreSQL epinglait BusyBox et busybox-binsh `1.37.0-r34`, OpenSSL `3.5.10-r0` et libxml2 `2.13.9-r5`, construits localement. Trivy et CI distante sur cette revision restaient a executer. GO local uniquement; NO-GO release/production maintenu.

Profils de configuration `.env` - 17 decembre 2026: les quatre fichiers actifs ont ete remis en ordre par groupes sans modifier les secrets de `.env` ou `.env.mvp.local`. Le modele racine et l'exemple Next.js utilisent la meme variable API; ports, hotes, URL et origines restent adaptes a chaque profil. Voir [ENVIRONMENT-PROFILES](operations/ENVIRONMENT-PROFILES.md). Les exemples des archives et de LIBRARY conservent leurs contrats historiques. Aucun schema ni route n'est modifie.


## Increment de gestion des comptes � 17 d�cembre 2026
Le r�pertoire Auth poss�de maintenant une route PATCH versionn�e pour le nom affich� et l'�tat actif, prot�g�e par users:update. La d�sactivation r�voque les sessions et refresh tokens dans la transaction tenant-scoped et �crit l'audit; l'email et les r�les restent immuables. L'interface affiche ces actions selon RBAC et confirme la d�sactivation. Le build pr�c�dent a r�ussi avant les derni�res modifications; le contr�le mock cibl� passe 1/1, les tests unitaires API 85/85 et Web 42/42. La suite PostgreSQL et la migration du profil persistant restent � qualifier. Le NO-GO release/production demeure.


## Cible de production Vercel � 17 d�cembre 2026
L'objectif de livraison a �t� r�vis� vers Vercel. L'architecture documente deux projets (Web Next.js et API NestJS) sur le m�me monorepo, avec PostgreSQL externe et migrations Knex s�par�es. Le build Next conserve son mode standalone pour Docker local et l'�carte quand VERCEL est d�fini. Les comptes/projets Vercel, la branche Git publi�e, PostgreSQL de production, secrets, domaine/TLS/CORS, co�t, sauvegarde/restauration et supervision ne sont pas configur�s ici; aucun d�ploiement n'est revendiqu�. Le NO-GO production reste en place.


## Requalification du 17 decembre 2026
Le checkout est aligne sur origin/master au SHA publie 5d3b4d68f59e6da3e777cf7532c4a389680a92a4. Build standard, build Web Vercel, check:no-ts, API unit 87/87, Web 42/42, E2E mock 47/47, PostgreSQL jetable 51/51, audit production 0 vulnerabilite et migrations MVP 27/27 sont confirmes. CI run #9 echoue au scan Trivy de PostgreSQL: krb5-libs 1.22.3-r0 expose CVE-2026-137717 (HIGH), corrige en 1.22.4-r0. Dockerfile mis a jour; build local installe la version fixe, nouveau CI/scan a executer.

La cible Vercel reste non deployee: aucun projet Vercel n'est lie, aucune base PostgreSQL production ni secrets, domaines/CORS, sauvegarde/restauration, RPO/RTO, alerting ou responsables d'exploitation ne sont valides. NO-GO release/production maintenu.


## CI distante requalifiee - 17 decembre 2026
Le commit publie 91624c690b4e46d1fb029ee851b28da81ae436e4 a passe le run GitHub Actions #10 ([run 50043577440](https://github.com/mamsystemsne-tech/sigasp/actions/runs/50043577440)): 36/36 etapes reussies, dont audit, builds, Trivy, tests unitaires/Web/Playwright, migrations PostgreSQL, integration, E2E navigateur et restauration/assertions RLS/privil�ges. Le finding CVE-2026-137717 sur krb5-libs a ete corrige par pin 1.22.4-r0. CI est verte sur ce SHA; aucun GO production n'en resulte sans qualification Vercel et exploitation.

## Requalification locale et CI - 23 decembre 2026
HEAD correspond a origin/master au SHA d67d5e751150affff4ffddfcc9531d365f5c05a9. GitHub Actions run #11 (50045215478) est vert, 36/36. Le projet Compose sigasp-mvp-recovery est sain (API 30010, Web 30011, PostgreSQL 55432); login, /auth/me avec ORG_ADMIN et logout reussissent. Voir [la requalification locale et Vercel](roadmap/REQUALIFICATION-LOCAL-VERCEL-2026-12-23.md). Vercel reste non lie et production NO-GO.
Correctif CI PostgreSQL - 23 decembre 2026: GitHub Actions run #12 echoue au build image, car l'index Alpine v3.24 ne contient plus les pins BusyBox r34 et krb5-libs 1.22.4-r0. Le build Docker local force sans cache a reproduit l'echec. Les versions courantes r35 et krb5-libs 1.22.5-r0 sont maintenant epinglees; le build local force sans cache passe. Scan Trivy local non termine et run CI de confirmation en attente. Ne pas declarer cette gate verte avant le nouveau run. Voir la [requalification](roadmap/REQUALIFICATION-LOCAL-VERCEL-2026-12-23.md).
CI et securite requalifiees - 23 decembre 2026: le correctif `d8f2497aaab03f6f314ae8d3b10d9d417e1b2739` est publie sur master. GitHub Actions run #13 (`51404472119`) a termine avec succes, 36/36 etapes, incluant build image PostgreSQL et Trivy. Le build local force sans cache reussit avec BusyBox/busybox-binsh 1.37.0-r35 et krb5-libs 1.22.5-r0; le scan Trivy 0.76.2 local de l'image PostgreSQL Alpine 3.24.4 retourne 0 finding CRITICAL/HIGH avec --ignore-unfixed. Le run #12 echoue et les faits sont traces dans la requalification du 23 decembre. Vercel reste non deployee et NO-GO production.

## Addendum 23 December 2026 - Workflow assignment candidates
Implemented tenant-scoped GET /workflows/instances/:id/assignment-candidates and replaced manual UUID entry in the Web assignment/delegation form with a candidate select. Candidates are active users with at least one permission for an outgoing transition from the instance state; separation-of-duties rules match the assignment service. Response is capped at 200 and exposes only id/displayName. Assignment/delegation POST rechecks eligibility. PostgreSQL integration assertion added; execution evidence is recorded after the focused checks complete.


Validation completed locally on 23 December 2026: npm run test:web passed 42/42; npm run test:unit passed 88/88 across 12 files; npm run check:no-ts passed; npm run build passed (99 JavaScript files checked and Next production build compiled); git diff --check passed. The new PostgreSQL assertion was not run against the persistent MVP database; the next remote CI must confirm it on the disposable PostgreSQL integration environment. GitHub Actions run 51406917585 for the prior docs commit completed success (36/36), before this change.


CI correction - 23 December 2026: run 51409132780 failed at Playwright because the Workflow assignment E2E still filled the assignee as text and its mock API had no assignment-candidates GET response. Reproduced locally: the same scenario timed out after 30 seconds; added the tenant candidate mock and selected its option. Focused scenario passed 1/1 (18.5s including server startup); full npm run test:e2e:web passed 47/47 (3.5m). This change is being published for a fresh CI run; PostgreSQL integration, image scans, and restore gates remain unverified for the candidate-route commit until that run completes.


OpenAPI operation-count follow-up (23 December 2026): PostgreSQL integration on run 51412464465 had one failure at auth.integration.spec.js because the cumulative OpenAPI assertion expected 89 operations and received 90 after GET /workflows/instances/:id/assignment-candidates. Updated the assertion to 90. Previous steps in that run passed: image build/scan, Playwright 47/47, migrations, and API/PostgreSQL smoke test. PostgreSQL suite, real-browser E2E, and restore remain unverified until a fresh run completes.


CI confirmation - 23 December 2026: GitHub Actions run #17 (51413742218), commit abf3a39c, completed success with all 36/36 steps. It includes image build/scan, Playwright, migrations, API/PostgreSQL smoke, consolidated PostgreSQL integration, real-browser PostgreSQL E2E, backup/restore and runtime privilege verification. The new Workflow candidate route, PostgreSQL assertion and OpenAPI count of 90 are covered. Vercel projects, target PostgreSQL/secrets/domains and production operations remain external gates.


MFA operator Web follow-up (23 December 2026): the existing recovery request and approval routes are now exposed from the user directory and pending-request queue, using reusable LibraryFormPanel fields. Both forms require current password, one-time TOTP/recovery code, and case reference; approval also confirms the reset impact. RBAC and all eligibility/separation checks remain server-authoritative. No route, migration, table, or OpenAPI contract changed, so the data dictionary and ERD need no update. Validation: Web unit tests 43/43, mock/browser E2E 48/48, API/Web build passed, check:no-ts passed (99 JavaScript files, no TypeScript). PostgreSQL tests of the API contract are pre-existing evidence and do not constitute a real PostgreSQL browser test of this UI. Identity verification out-of-band remains an operator process to define and evidence. Vercel deploy is not yet possible from this checkout: no linked project, CLI, or VERCEL_TOKEN is available. Remote CI for this tranche remains pending.


MFA Web release qualification - 23 December 2026: commit 9b525a07 is published on master. GitHub Actions run #18 (51419476379) completed successfully with 36/36 steps. Local evidence for the commit: Web unit 43/43; mock/browser E2E 48/48; API/Web build; check:no-ts; git diff --check. The two MFA Web interactions use the already documented API routes and do not change persistence or OpenAPI. CI does not run a real-browser PostgreSQL scenario specifically for MFA recovery. No Vercel deployment is implied: project linkage, account authorization, production database, production secrets, domains/TLS, and operations remain gates.

Local host MVP profile correction - 23 December 2026: bare `npm run dev` loads the standard root `.env` and attempts PostgreSQL `127.0.0.1:5432`. In the current Docker MVP project the host-published PostgreSQL port is `55432`, while no listener exists on 5432; an API health request reproducibly returned 500 with `ECONNREFUSED 127.0.0.1:5432`. Added `npm run dev:mvp:host`: it reads only non-secret port settings from the ignored `.env.mvp.local`, points the host API to the published PostgreSQL port, sets host Web CORS/API origins, and checks TCP reachability before starting. It never migrates, seeds, resets, or deletes data. Local verification: helper tests 2/2; `check:no-ts`; API/Web build; with the existing `sigasp-mvp-recovery` volume untouched, API health returned `ok/up`, Web returned 200, and a deliberately nonexistent login identity returned 401. This reproduces the same class of failure as the supplied support report but does not prove that old request ID had this cause; it was absent from retained container logs. CI run #19 passed before this host-profile change; a new run is required for the added test and script.

CI confirmation for host MVP dev fix - 23 December 2026: GitHub Actions run #20 (51423995570) for commit acc03c3d completed successfully. The `validate` job reports 37/37 steps successful, 0 failed and 0 skipped, including `Test local Docker MVP host profile`, API/Web image checks, unit and Playwright tests, PostgreSQL integration, real-browser PostgreSQL E2E, backup/restore and runtime privileges. The original support reference remains unmatched in retained logs; only the same 5432-versus-55432 failure mode has been reproduced with a new request ID. Vercel project/account access and production infrastructure gates remain open.

Auth Web password-recovery follow-up (24 December 2026): the operator issue flow and public completion form now use the accepted ADR-0007 API contracts. The Web requires an operator identity-verification acknowledgement, reauthenticates the issuer with their current password, shows the one-use token once in volatile UI state, and sends public completion without a Bearer token. The form explains the 15-minute expiry and that MFA remains enabled. No route, table, migration, or OpenAPI contract changed. Local checks: Web unit 45/45, browser mock E2E 50/50, API unit 88/88, API/Web build, check:no-ts and production dependency audit (0 vulnerabilities). These checks do not replace a PostgreSQL-backed browser test or approval/evidence of the organization's out-of-band identity and delivery procedure. Vercel remains unlinked; `vercel` CLI is absent and the browser bridge reports unavailable. Production is NO-GO.


CI confirmation for host MVP profile docs (24 December 2026): GitHub Actions run #21 (51425617072), commit 2f3a0720, completed successfully. The validate job has 37/37 steps successful, 0 failed and 0 skipped. This CI run predates the password-recovery Web changes in the current worktree; those changes still require their own remote CI run.
