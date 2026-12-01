# Backlog global et ordre d'exécution

## Baseline V21 vérifiée le 18 novembre 2026
- [x] État courant inventorié : 23 migrations actives, 51 fichiers dans l'archive historique, 38 fichiers dans l'ancien arbre source, 22 fichiers de test et 95 fichiers JavaScript.
- [x] PostgreSQL 16 jetable provisionné avec rôles bootstrap, runtime et migrator.
- [x] `npm run check:no-ts` passé : aucun fichier TypeScript/TSX.
- [x] `npm run build` passé : 95 fichiers JavaScript contrôlés.
- [x] 82 tests unitaires passés.
- [x] 47 tests PostgreSQL/HTTP passés sur PostgreSQL 16 jetable.
- [x] `npm audit --omit=dev` passé : zéro vulnérabilité de production.
- [ ] Certification production : ouverte selon les gates des phases suivantes.

## Phase V22 — Audit du modèle PostgreSQL
- [x] Appliquer les 23 migrations Knex actives sur PostgreSQL 16.15 jetable et inventorier le schéma réel.
- [x] Réconcilier les noms des tables réelles avec le dictionnaire : 48/48 concordants.
- [x] Vérifier les 43 tables possédant `tenant_id` : RLS forcée et policy `app.tenant_id`, 0 écart.
- [x] Ajouter à l'ERD les huit entités réelles précédemment absentes.
- [x] Générer depuis le catalogue PostgreSQL l'inventaire physique : 459 colonnes, 349 contraintes, 176 index.
- [x] Approuver le schéma existant comme baseline canonique V22 strictement limitée aux objets livrés; voir [ADR-0013](../architecture/ADR-0013-v22-canonical-schema-approval.md).
- [ ] Valider séparément les exigences et règles métier des domaines/fonctionnalités non livrés.
- [x] Consigner les preuves et limites dans [SCHEMA-AUDIT-V22](../database/SCHEMA-AUDIT-V22.md).

## Phase 1 — Socle monorepo
- [x] Workspaces, conventions, agents, check JavaScript.
- [x] Lockfile npm reproductible; CI avec installation `npm ci`, contrôles JavaScript, tests unitaires et intégration PostgreSQL.

## Phase 2 — NestJS
- [x] bootstrap, module racine, Swagger, health.
- [x] Configuration centralisée par `ConfigModule` et validée avec Zod, partagée entre l’API et Knex.
- [x] Filtre d’exceptions, pipe de validation Zod, logs structurés avec identifiant de requête et limite de débit globale.

## Phase 3 — Knex / PostgreSQL
- [x] provider Knex, migration foundation, seed dev, commandes.
- [x] rôles DB séparés runtime/migration pour les volumes neufs, CI et API; la procédure de transition des volumes existants est documentée, mais doit être répétée sur clone puis exécutée par environnement. Le schéma métier canonique, migrations domain-by-domain et rollback tests restent à faire. Voir [ADR-0004](../architecture/ADR-0004-postgresql-role-separation.md) et la [procédure](../operations/POSTGRES-ROLE-TRANSITION.md).

## Phase 4 — Données
- [x] transaction explicite et tenant transaction-local.
- [x] Repositories Knex et contraintes PostgreSQL; pagination/filtres, transactions tenant-locales, idempotence, verrouillages et outbox livrés par domaine selon les contrats courants, avec suites unitaires et PostgreSQL passantes.
- [ ] Mesurer les plans `EXPLAIN` et la capacité sur un jeu représentatif après définition des volumes et objectifs de latence; aucune mesure de performance représentative n'est documentée.

## Phase 5 — Sécurité
- [x] Login/logout, refresh rotatif avec détection de rejeu, sessions révocables, RBAC initial et bootstrap du premier administrateur.
- [x] Secrets de production non-placeholder, de longueur minimale et distincts entre runtime, migrator et JWT; validation bootstrap/runtime/migrator à l'initialisation d'un volume PostgreSQL neuf.
- [x] ACL runtime PostgreSQL : catalogues tenants/RBAC en lecture seule, état des migrations inaccessible, audit en insertion seule.
- [x] Audit append-only imposé par triggers PostgreSQL `UPDATE`/`DELETE`/`TRUNCATE`, testé sous le rôle migrator.
- [x] Garde PostgreSQL transversale : toute table munie de `tenant_id` doit avoir RLS forcée et une policy liée à `app.tenant_id`.
- [x] Contrôleurs Auth et Stock; guards globaux d'authentification et d'autorisation par permission.
- [x] RBAC Transferts, Workflow, Procurement et Finance; permissions de transitions et contrôle serveur de séparation des tâches.
- [x] Limitation de débit du login spécialisée par IP et par compte tenant/email, avec clé hashée, test HTTP PostgreSQL et stockage PostgreSQL partagé multi-réplica.
- [x] Stockage PostgreSQL partagé des limites HTTP globales et Auth, avec compteurs atomiques, clés hashées, expiration et tests multi-instance/concurrence.
- [x] MFA TOTP optionnel avec secret chiffré, confirmation d'enrôlement, anti-rejeu, codes de secours hashés à usage unique, audit et révocation des sessions lors du retrait.
- [x] Politique MFA obligatoire par rôle/tenant, auditée et modifiable par `ORG_ADMIN`; accès restreint à l'enrôlement jusqu'à confirmation TOTP.
- [x] Récupération de mot de passe administrée (`users:recover`) : revalidation admin, jeton aléatoire hashé à usage unique (15 min), révocation des sessions, audit et RLS forcée; remise hors bande manuelle, sans récupération MFA.
- [x] reset opérateur du facteur MFA (`users:mfa:recover`) : autre administrateur MFA actif, mot de passe courant, référence de dossier, cible sous politique obligatoire, audit, révocation et ré-enrôlement restreint; auto-reset et rôles hors politique refusés.
- [x] Clés API tenant-scoped : secret bearer hashé et révélé une fois, scopes bornés/intersectés avec le RBAC courant, expiration, révocation, step-up mot de passe/MFA, audit et invalidation après récupération Auth.
- [x] Double approbation opérateur de reset MFA : demande MFA step-up à durée courte, approbateur distinct avec seconde vérification, reset atomique et audit.
- [ ] Vérification d'identité hors bande prouvée par procédure opérateur, envoi automatique/récupération autonome et gestion centralisée des secrets/rotations de clés.
- [ ] Tests négatifs inter-tenant exhaustifs par domaine, exhaustivité/corrélation de l'audit, secrets management et certification production.

## Phase 6 — Docker
- [x] Revue statique XSS bornée au workspace web MVP (Auth/Procurement) le 24 novembre : aucun sink HTML brut, exécution dynamique ou URL de navigation API-driven trouvé; revue exhaustive et validation cible toujours ouvertes. Voir [ADR-0016](../architecture/ADR-0016-web-api-session.md) et le [rapport V28](V28-CERTIFICATION-REPORT.md).
- [x] Reconstruire `sigasp-web:local` depuis le checkout avec l'URL API locale documentée; smoke HTTP/CSP en conteneur non-root, read-only et sans capacités : 200, nonces distincts/propagés, aucun `unsafe-*`.
- [x] Gate Trivy des images CI locales : le 1er décembre 2026, le scanner épinglé `aquasec/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb` analyse les tags `sigasp-api:ci`, `sigasp-api-migrate:ci`, `sigasp-web:ci` et `sigasp-postgres:ci`; code 0 pour chacun, aucun finding CRITICAL/HIGH avec `--ignore-unfixed`. Digests respectifs : `84d7a8834e12f0e7651ca0242bc335a4902aaf9fb8bb800ad70dbd5be5cd7ae7`, `e81b035be9efb7623beb57fba76496eaff9607c47b60fa3a20fba9e3f49604ed`, `fceea14b1d83130edf653917368658cf82afbd2b1ae9c4043eeb545f486b2b17`, `bf3019ebcd414781056966eee19f66a6b64e67bd450707cd917341602bac0f87`. Le scan porte sur les images CI locales et ne prouve ni un run distant ni le scan d'une image promue.
- [x] API image non-root + PostgreSQL Compose + healthchecks.
- [x] Aligner les ports locaux API/web/PostgreSQL, ajouter le service web Next standalone non-root, ses assets réellement utilisés et les scripts de build/démarrage des workspaces; conserver le volume PostgreSQL et garder le job de migration explicite. Voir [ADR-0017](../architecture/ADR-0017-deployable-mvp-packaging.md).
- [x] Valider les builds et smokes de l'image web, la configuration Compose, API/web/PostgreSQL 16 et les 24 migrations actives sur un volume jetable; aucun volume persistant préexistant n'a été touché.
- [x] Runtime API sans privilèges d'élévation, capacités supprimées, système de fichiers en lecture seule et `/tmp` isolé.
- [x] Image PostgreSQL 16 Alpine épinglée par digest; conteneur explicitement exécuté sous `postgres` et testé avec racine read-only, tmpfs dédiés et `no-new-privileges`.
- [x] Construire les images API et migration avec `npm ci`/lockfile et dépendances runtime seules; bases Node 22 distroless épinglées, UID 65532, npm/Corepack absents, SBOM attestées, migration exercée sur PostgreSQL jetable et contrôles CI configurés.
- [x] rôles init DB distincts et job de migration Compose dédié.
- [x] Générer une attestation SBOM BuildKit pour les images API et migration.
- [x] Configurer une gate Trivy CI pour les CVE critiques/hautes corrigibles des images API, migration et PostgreSQL; exécution distante en attente.
- [x] Exercices locaux de dump/restauration PostgreSQL (21 et 25 novembre) : après 24 migrations actives, vérifier 43 tables tenant avec RLS forcée, deux triggers append-only et les ACL runtime; le 25 novembre, répéter sur `sigasp-mvp-local` et supprimer la base de restauration ainsi que le dump temporaire. Le workflow CI contient aussi cette gate mais son exécution distante n'est pas vérifiable; aucune sauvegarde hors hôte/production, rétention, chiffrement ni RPO/RTO n'a été validé. Voir le [rapport V28](V28-CERTIFICATION-REPORT.md) et la [procédure](../operations/POSTGRES-BACKUP-RESTORE.md).
- [ ] profils dev/test/prod, sauvegarde/restauration de production chiffrée avec rétention, RPO/RTO et répétition par environnement. Le GO local backend V28 est confirmé; l'audit statique de `C:\LIBRARY` est terminé et un atelier UI original, sans API ni données métier, a été initialisé. Cela ne vaut ni validation de licence ni intégration aux contrats API. Voir [l'évaluation UI/UX](LIBRARY-WEB-UI-ASSESSMENT.md); ne pas présumer de parité avec les 49 modules source. Les images API/migration reconstruites le 21 novembre ont SBOM, UID 65532 et smoke réussi (24 migrations, API health 200), mais ne sont pas rescannées Trivy. Les tentatives de DB officielles restent bloquées; le candidat PostgreSQL 16.16 téléchargé le 24 novembre conserve `gosu` compilé avec Go 1.24.6 et n'a pas de résultat scan. Le dépôt GitHub déclaré est vide (0 workflow/run) et aucun remote n'est configuré, donc la CI distante ne peut pas être vérifiée. La stack MVP locale est lancée avec un fichier `.env.mvp.local` ignoré par Git et un volume isolé. Le tenant `SIGASP-DEV` est initialisé et l'administrateur local `admin@sigasp.local` a été vérifié; ce compte ne vaut pas pour la production. Rétablir les téléchargements, obtenir une gate Trivy complète qui passe, la CI et les approbations/environnements de production avant release.

- [x] Lancer le MVP dans un projet Compose local isolé le 25 novembre : 24 migrations actives, API/web/PostgreSQL sains, HTTP 200 et nonce CSP vérifié; volume dédié distinct de l'ancien volume. Le bootstrap administrateur reste à faire; ce lancement ne vaut pas GO production.

## Phase 7 — Tests
- [x] tests unitaires de contrat; intégration PostgreSQL conditionnelle.
- [x] tests unitaires des primitives Auth et tests PostgreSQL/HTTP conditionnels couvrant login, RBAC Stock, rotation/révocation et isolation tenant.
- [x] migration Auth testée en down/up sur PostgreSQL jetable; intégration HTTP/Auth/RBAC/PostgreSQL.
- [x] migration MFA testée en down/up sur PostgreSQL jetable; parcours HTTP MFA PostgreSQL couvrant activation, anti-rejeu, codes de secours, désactivation, révocation des sessions et audit.
- [x] politique MFA par rôle testée sur PostgreSQL jetable; migration `202611160001_auth_mfa_policy.js` vérifiée en down/up, RLS forcée, sessions d'enrôlement restreintes et accès métier débloqué après confirmation.
- [x] récupération de mot de passe Auth testée sur PostgreSQL jetable; émission/consommation à usage unique, rejeu refusé, sessions révoquées, audit, table RLS forcée et migration `202611160002_auth_password_recovery.js` vérifiée en down/up.
- [x] reset MFA opérateur Auth testé sur PostgreSQL jetable; demande à durée courte, double step-up, approbateur distinct, référence concordante, expiration, cibles hors politique refusées, sessions/clés révoquées, audit et ré-enrôlement restreint; migration `202611170001_mfa_recovery_approval.js` vérifiée en down/up.
- [x] clés API testées sur PostgreSQL jetable; révélation unique, hash seul, step-up MFA par code à usage unique, scopes, RLS/isolation tenant, expiration, révocation, audit et invalidation après reset mot de passe/MFA; migration `202611160004_api_keys.js` vérifiée en down/up.
- [x] migration Stock entrepôts/emplacements testée en down/up sur PostgreSQL jetable; intégration PostgreSQL/HTTP.
- [x] migration Procurement testée en down/up sur PostgreSQL jetable; cycle d'approbation et attribution concurrente intégrés.
- [x] migration Lots testée en down/up sur PostgreSQL jetable; intégration PostgreSQL de RLS, traçabilité, rappels, expiration, soldes et transferts ventilés.
- [x] migration Finance testée en down/up sur PostgreSQL de test; intégration des budgets, journaux équilibrés, paiements et contre-écritures.
- [x] migration Procurement matching testée en down/up sur PostgreSQL de test; intégration des commandes, réceptions, factures et workflows d'exception.
- [x] migration Offline sync testée en down/up sur PostgreSQL de test; intégration de l'inbox/outbox, des séquences par appareil, de la reprise idempotente et des permissions.
- [x] transferts internes idempotents, atomiques et testés avec concurrence PostgreSQL et RBAC HTTP.
- [x] définitions et transitions Workflow avec permissions, idempotence, audit append-only, RLS et gate d'approbation des transferts.
- [x] fournisseurs, demandes, offres, comparaison précise et attribution idempotente avec approbation Workflow, RLS, audit et tests PostgreSQL.
- [x] Vérifier la RLS forcée et la policy tenant sur les 43 tables tenant-scoped du schéma livré (V22-03), avec des scénarios négatifs inter-tenant dans les tests PostgreSQL des domaines actuellement livrés.
- [ ] Étendre ces tests aux domaines et tables futurs au moment de leur livraison; l'audit du catalogue ne valide pas les comportements métier des domaines absents.
- [x] Ajouter le parcours transversal PostgreSQL demande d'achat -> approbation -> attribution -> réception -> Stock/Lots -> facture/rapprochement; voir ADR-0015. Le test service-level ne remplace pas un E2E HTTP/RBAC.
- [x] Définir un plancher anti-régression unit-only sous délégation le 19 novembre 2026 : 32 % statements, 33 % lignes, 33 % branches et 21 % fonctions, arrondis vers le bas de la mesure initiale sur 83 tests (32,37 %, 33,27 %, 33,74 %, 21,57 %). Après l'ajout V23, les 83 tests mesurent 32,18 %, 33,08 %, 33,44 % et 21,42 %; le plancher passe. Ce n'est pas un seuil de qualité métier; intégrations PostgreSQL et E2E restent séparés.

## Phase 8 — Documentation & gouvernance
- [x] ADR, architecture, sécurité, transactions, inventaire, backlog.
- [x] Contrats Auth/RBAC (dont récupérations mot de passe/MFA administrées), Stock, transferts, Workflow, Procurement, Lots et Finance; dictionnaire, migration map et ERD mis à jour.
- [x] Contrat OpenAPI Auth des dix-neuf opérations : flux publics/protégés, MFA, récupérations, clés API, erreurs 429 et protection des secrets.
- [x] Contrat OpenAPI complet des 79 opérations HTTP actuellement exposées : Health, Auth, Stock, Transferts, Workflow, Procurement, Lots, Finance et Offline; il ne revendique pas la parité avec les 49 modules source.
- [ ] Inventorier et prioriser les routes cibles non livrées après validation des cas d'usage; l'inventaire des modules source ne constitue pas un contrat d'API et ne permet pas d'inventer les routes attendues.
- [x] Dictionnaire et ERD synchronisés avec le schéma PostgreSQL V22 livré (48 tables); voir V22-02 et V22-04.
- [ ] Valider le dictionnaire et l'ERD métier complets après arbitrage des domaines non livrés.
- [x] Documenter les procédures PostgreSQL de transition des rôles et de sauvegarde/restauration; voir [transition](../operations/POSTGRES-ROLE-TRANSITION.md) et [sauvegarde/restauration](../operations/POSTGRES-BACKUP-RESTORE.md).
- [ ] Exercer ces procédures sur les environnements cibles et approuver sauvegarde chiffrée, rétention, RPO/RTO et bascule par environnement.
- [x] Enregistrer les décisions approuvées dans les ADR-0001 à ADR-0017.
- [ ] Rédiger les ADR des arbitrages métier encore ouverts après approbation; ne pas préjuger des règles.

## Phase 9 — Web/UI/UX
- [x] Auditer statiquement `C:\LIBRARY`; le demandeur confirme détenir les droits sur Gull et ses assets et autorise explicitement copie, transfert et adaptation.
- [x] Adapter dans `apps/web` le shell Gull (navigation, recherche, menus, RTL et mobile), le cadre de connexion et les assets visuels autorisés; conserver les routes/contrats SIGASP et exclure Prisma, les routes et l'authentification LIBRARY.
- [x] Décider une frontière navigateur→API avec jetons volatils, refresh coalescé et permissions serveur faisant autorité; documenter les risques XSS et la reconnexion après rechargement dans [ADR-0016](../architecture/ADR-0016-web-api-session.md).
- [x] Livrer le premier parcours fondé sur les contrats existants : liste/détail commandes et création de réception Procurement→Stock/Lots; aucune mutation PATCH/DELETE inventée.
- [x] Ajouter tests web Node sur client Bearer/rotation, receiver `fetch`, erreurs, validation et idempotence; 7 tests passent.
- [x] Vérifier build Next, `check:no-ts`, build API, audit npm et E2E Playwright contre mock API; 2 tests passent pour login/MFA, permissions, réception idempotente, stockage volatil, recherche, modes de navigation, RTL et tiroir mobile.
- [x] Adapter sélectivement les tokens et états CSS Gull au shell SIGASP, sans embarquer Tailwind ou les assets/styles inutilisés; documenter l'image standalone et les ports dans [ADR-0017](../architecture/ADR-0017-deployable-mvp-packaging.md).
- [x] Valider le parcours navigateur contre NestJS/PostgreSQL 16 jetables avec CORS local et rôles/permissions réels : 2 E2E passent, dont réception et rejeu idempotent avec balance Stock vérifiée; aucune donnée persistante n'est utilisée.
- [x] Ajouter une CSP de production par nonce avec `strict-dynamic`, `connect-src` limité à l'origine API configurée et en-têtes HTTP complémentaires; rendre les routes dynamiques et vérifier nonce par réponse, propagation aux scripts et absence de violation CSP dans les 2 E2E mock. Image web construite puis testée en UID 65532, read-only, sans capacités et sans URL API runtime; GET et login mock répondent 200 sans violation CSP. En développement seulement, les exceptions styles inline/`unsafe-eval` sont activées pour Next/Turbopack.
- [x] Étendre l'audit de contraste Playwright aux nœuds texte, champs et placeholders des états UI visités; `npm run test:e2e:web` passe 2/2 avec seuils 4,5:1 (texte courant) et 3:1 (grand texte). Les fonds image et opacités de groupe non mesurables sont explicitement exclus; voir [ADR-0016](../architecture/ADR-0016-web-api-session.md).
- [ ] Vérifier CORS, TLS et comptes/permissions dans l'environnement cible; le test local ne certifie pas la configuration de production.
- [ ] Valider la CSP nonce et la revue XSS dans l'environnement cible, mesurer la charge SSR et définir le cache du reverse proxy/CDN; compléter la revue d'accessibilité et la validation visuelle responsive. Les E2E locaux vérifient noms/états requis des champs, contraste pour les contenus mesurables des états visités, focus des dialogues et menus avec Échap, hiérarchie Connexion/MFA et absence de violations CSP, sans constituer une revue WCAG complète ni une revendication d'équivalence pixel par pixel.

## Ordre métier obligatoire
1. Stock -> 2. Transferts -> 3. Workflow -> 4. Procurement -> 5. Lots -> 6. Finance -> 7. Triangulation -> 8. Offline.
Chaque domaine suit : source mapping -> règles métier -> modèle données -> migration -> repository -> service -> contrôleur -> permissions -> audit -> tests unitaires -> tests PostgreSQL -> documentation.

### Stock — incréments initial et localisation
- [x] Modèle produits minimal et registre de mouvements append-only, tenant-scoped.
- [x] Idempotence, verrouillage produit et rejet du stock négatif.
- [x] Service NestJS interne et tests unitaires / PostgreSQL.
- [x] Listing tenant-scoped paginé et filtrable avec snapshot transactionnel cohérent.
- [x] Entrepôts et emplacements tenant-scoped avec RLS forcée et compatibilité des écritures historiques.
- [x] Transferts internes same-warehouse et immédiats inter-entrepôts, lignes immuables, destination immuable, idempotence, FK composites, audit et exécution atomique; expédition/réception différée et stock en transit restent hors périmètre.
- [x] Analyse V23 des transferts historiques: cartographie corrigée pour distinguer le transfert inter-entrepôts immédiat livré du cycle différé non spécifié; aucune migration historique exécutée.
- [ ] Spécifier les états et invariants d'expédition/réception différée, quantités en transit, réception partielle, écarts, annulation et lots avant toute évolution de schéma; voir [analyse V23](./V23-TRANSFER-SOURCE-ANALYSIS.md).
- [x] Comparer les réceptions, mouvements Stock et formulaires historiques aux contrats V2; documenter l'écart de réception vers Stock/Lots et les schémas d'élimination divergents dans [l'analyse Stock V23](./V23-STOCK-SOURCE-ANALYSIS.md).
- [x] Vérifier le noyau Stock cible contre les spécifications catalogue/inventaire et les tests : 14 tests unitaires et 9 tests PostgreSQL Stock/Transferts passés sur base jetable.
- [ ] Décider le référentiel d'unités et les conversions, les champs MSI/seuils de réapprovisionnement à porter et leur comportement avant d'étendre le catalogue.
- [x] Décider et implémenter le périmètre de réception Procurement→Stock/Lots (lignes produit, unité stricte, entiers, emplacement physique, lot existant, atomicité/rejeu); voir [ADR-0015](../architecture/ADR-0015-procurement-stock-receipt.md). Les conversions, fractions, création/ventilation multi-lots restent hors scope.
- [ ] Approuver les règles d'inventaire physique, d'ajustement et d'élimination (écarts, motifs, autorisation, transitions, coût, lots et écriture de stock) avant de concevoir leur modèle V2.
- [x] Traçabilité Lots/expiration, rappels audités, soldes par lot et transferts multi-lots atomiques.
- [x] Audit transactionnel du cycle de vie des transferts : corrélation `requestId`, états source/destination, mouvements directionnels, instance Workflow et absence de doublons sur rejeu idempotent.
- [x] Contrat OpenAPI des neuf opérations Stock : corps, filtres paginés, réponses réelles, paramètres UUID, erreurs et sécurité Bearer.
- [x] Contrat OpenAPI des cinq opérations Transferts : lignes, idempotence, filtre d'état, réponses détaillées, approbation Workflow, erreurs et sécurité Bearer.

### Workflow — incrément approval
- [x] Définitions et graphes de transitions tenant-scoped et immuables.
- [x] Instances idempotentes, verrouillage de transitions, autorisation par permission et séparation des tâches.
- [x] Actions append-only, audit transactionnel, RLS PostgreSQL et approbation facultative avant exécution d'un transfert.
- [x] Intégration de l'approbation facultative dans la création et l'attribution d'une demande Procurement.
- [x] Affectations nominatives, délégation par le responsable courant, autorisation du titulaire, idempotence, audit et chaîne append-only.
- [x] Échéances absolues optionnelles fixées par un gestionnaire, conservées à la délégation; endpoint de détection tenant-scoped borné à 100 affectations courantes échues.
- [x] Intégration PostgreSQL négative : la détection des retards ne révèle aucune instance à un autre tenant.
- [x] Test HTTP RBAC : le rôle sans `workflow:read` ne peut pas consulter les retards.
- [x] Contrat OpenAPI de `GET /workflows/overdue` : schéma des résultats, codes 401/403 et plafond documenté.
- [x] Contrats OpenAPI d'affectation/délégation : échéance facultative/null, héritage à la délégation et corps strict.
- [x] Contrat OpenAPI complet des huit opérations Workflow : schémas de requête/réponse, paramètres UUID, sécurité Bearer et codes d'erreur, vérifiés sur le document généré.
- [x] Audit V24 des échéances manuelles, des retards et des limites de SLA automatiques; voir [analyse Workflow/Procurement V24](./V24-WORKFLOW-PROCUREMENT-SOURCE-ANALYSIS.md).
- [ ] SLA automatiques, escalades et notifications; nécessite une politique métier et un ordonnanceur.

### Procurement — demandes, commandes et rapprochement
- [x] Fournisseurs tenant-scoped et permissionnés.
- [x] Demandes d'achat et lignes immuables, idempotence payload-exacte et validation des produits.
- [x] Offres par fournisseur, couverture exacte des lignes et comparaison PostgreSQL sans arithmétique flottante JavaScript.
- [x] Attribution atomique/idempotente avec verrouillage de demande et approbation Workflow facultative, états d'offres et audit.
- [x] Création atomique du bon de commande immuable depuis l'offre gagnante; contrôles différés PostgreSQL des lignes et totaux.
- [x] Réceptions partielles, idempotentes et auditées; verrouillage concurrent et refus des quantités excédentaires.
- [x] Factures rapprochées par devise, prix et quantités reçues; écarts bloqués jusqu'à l'approbation Workflow; RLS et gardes DB.
- [x] Routes HTTP Procurement/RBAC, tests PostgreSQL des invariants, de la concurrence, de l'idempotence et des exceptions.
- [x] Contrat OpenAPI des seize opérations Procurement : schémas d'entrée/sortie, filtres paginés, montants décimaux et sécurité Bearer vérifiés sur le document généré.
- [x] Audit V24 des budgets Procurement, du portail fournisseur et des écarts entre budgets Finance existants et source historique; voir [analyse Workflow/Procurement V24](./V24-WORKFLOW-PROCUREMENT-SOURCE-ANALYSIS.md).
- [ ] Budgets Procurement, invitations/portail fournisseurs et triangulation.

### Lots — traçabilité et rappels
- [x] Configuration produit lot/expiration et lots tenant-scoped avec numérotation unique, idempotence et RLS forcée.
- [x] Références lot dans le ledger et les transferts, solde par lot, transfert multi-lots, vérification de rappel/expiration et concurrence PostgreSQL.
- [x] Rappel irréversible, audit transactionnel, permissions RBAC, routes HTTP, tests unitaires/PostgreSQL et documentation ERD/dictionnaire.
- [x] Contrat OpenAPI des quatre opérations Lots : filtres, dates, balance par emplacement, réponses réelles et sécurité Bearer.
- [x] Auditer les attributs historiques de chaîne du froid et confirmer l'absence d'événements température dans la cible; voir [analyse V25–V27](./V25-V27-DOMAIN-GAP-ANALYSIS.md).
- [ ] Administration des paramètres produit, rappels par Workflow, chaîne du froid et extensions de réception hors du périmètre borné par ADR-0015.

### Finance — budgets, journaux et paiements
- [x] Plan comptable tenant-scoped et immuable avec RBAC Finance.
- [x] Budgets immuables par compte de charge/période, sans chevauchement; garde DB sérialisée contre les dépassements.
- [x] Journaux équilibrés en précision décimale, idempotents, immuables après publication et impossibles à laisser en brouillon au commit.
- [x] Paiements entrants/sortants atomiques avec leur écriture; annulation par contre-écriture inverse idempotente et auditée.
- [x] RLS, FK composites, tests HTTP/RBAC, PostgreSQL, concurrence et cycle de migration `down/up`.
- [x] Contrat OpenAPI des onze opérations Finance : schémas décimaux, journaux équilibrés, filtres, réponses de paiement/contre-écriture et sécurité Bearer.
- [ ] FX, clôture/exercices comptables, rapprochement bancaire, paiement Finance des factures Procurement et intégration des budgets Procurement.
- [x] Auditer les écarts V25 entre les budgets Finance et les fonctions comptables non portées; voir [analyse V25–V27](./V25-V27-DOMAIN-GAP-ANALYSIS.md).

### Triangulation — rapprochement des pièces
- [x] Tracer le rapprochement exact déjà livré dans Procurement et confirmer que le module Triangulation reste un squelette; voir [analyse V25–V27](./V25-V27-DOMAIN-GAP-ANALYSIS.md).
- [ ] Décider tolérances, taxes, exceptions, autorisations, traitement des écarts et intégration Finance avant d'implémenter un parcours trois voies.

### Offline — commandes append-only initiales
- [x] Registre d'appareils tenant-scoped lié à l'utilisateur; révocation irréversible et RLS forcée.
- [x] Lots idempotents, opérations d'inbox ordonnées par séquence, bail de reprise, résultats et outbox acquittable.
- [x] Dispatch allowlisté vers les services Stock, Procurement et Finance; permission du domaine vérifiée par commande.
- [x] Tests PostgreSQL d'ordre, replay exact, refus de payload/sequence réutilisé, RLS, outbox, révocation et RBAC HTTP.
- [x] Contrat OpenAPI des six opérations Offline : appareils, synchronisation, outbox, acquittement, schémas, séquences, erreurs et sécurité Bearer.
- [x] Auditer l'écart V27 entre la synchronisation générique historique et les trois commandes métier Offline V2; voir [analyse V25–V27](./V25-V27-DOMAIN-GAP-ANALYSIS.md).
- [ ] Versions optimistes par ressource, tombstones métier, stratégies de résolution explicite et réplication lecture/écriture des autres commandes.

## Gate de production — mise à jour du 26 novembre 2026
- [x] Rejouer les contrôles locaux sans PostgreSQL : `check:no-ts`, build (96 fichiers JS), unitaires (83/83), web (7/7) et audit npm (0 vulnérabilité signalée).
- [x] Qualifier la fin de processus Playwright sur Windows : le 1er décembre 2026, `npm run test:e2e:web` se termine avec le code 0; 2/2 scénarios passés, aucun échec ni test ignoré.
- [x] Scanner le tag PostgreSQL personnalisé réellement référencé par la CI : `sigasp-postgres:ci` (`sha256:bf3019ebcd414781056966eee19f66a6b64e67bd450707cd917341602bac0f87`) passe Trivy 0.76.2 épinglé le 1er décembre 2026, code 0, sans finding CRITICAL/HIGH corrigible. L'image amont PostgreSQL 16.16 (`sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d`) avait un résultat différent; aucun digest CI n'a été changé. Le scan distant reste à exécuter.
- [ ] Rétablir une CI distante vérifiable et qualifier les images API, migration et web courantes; origin est désormais configuré, mais aucune branche distante n'est publiée.
- [ ] Identifier l'environnement cible et ses responsables; approuver sauvegarde/restauration, chiffrement, rétention, RPO/RTO, secrets/rotations, CORS/TLS, CSP/XSS, observabilité et rollback avant le GO production.
- [ ] Faire valider le périmètre fonctionnel MVP et les arbitrages métier nécessaires avant tout portage V23–V27 hors scope courant.

Voir le [suivi de qualification du 26 novembre](./PRODUCTION-READINESS-2026-11-26.md). Aucun schéma ou contrat API n'a changé pendant cette qualification.

### Supplément de qualification — 26 novembre 2026

Les items locaux E2E mock suspendu et PostgreSQL vulnérable ci-dessus sont supersédés : exécution mock 2/2 code 0; base initiale 27 High/Critical; image durcie locale 0 High/Critical, avec 48/48 tests PostgreSQL d'intégration et 2/2 E2E réels réussis. L'image et son intégration au workflow sont préparées dans le suivi `PRODUCTION-READINESS-2026-11-26.md`. À faire avant release : exécuter le workflow CI réellement sur le dépôt distant, puis fermer les gates d'environnement cible, sauvegarde/restauration/RPO/RTO, TLS/CORS/CSP, rotation des secrets, observabilité et approbations du périmètre métier.
### Supplément CI et scans des images — 26 novembre 2026

Les précédents constats de vulnérabilité des images API/migration/web sont supersédés : les trois avaient chacune une HIGH dans `libzstd1` du digest Distroless Debian 13.7; après mise à jour des Dockerfiles vers l'image officielle Debian 13.8, les quatre images CI (API, migration, web, PostgreSQL) passent le filtre Trivy CRITICAL/HIGH avec zéro finding. Les images finales passent leurs smokes; actionlint est propre après correction des trois variables de boucle inutilisées. Les tests actuellement rejoués sont documentés dans `PRODUCTION-READINESS-2026-11-26.md`. Il reste à exécuter la CI sur le dépôt distant (origin is configured, but no remote branch is published), identifier/approuver l'environnement et les responsables, exercer sauvegarde/restauration/rollback, définir RPO/RTO, secrets/rotation, CORS/TLS/CSP/XSS et observabilité, puis confirmer les arbitrages métier.

Qualification locale finale : PostgreSQL jetable démarré depuis l'image finale, 24 migrations appliquées par l'image migrator finale, puis image API finale répondant HTTP 200 sur `/api/v1/health`. Le remote origin est configuré, mais ne publie aucune branche; ne pas clôturer le gate de CI distante ni le GO production.

### Correction du health gate CI PostgreSQL — 27 novembre 2026

- [x] Stabiliser la détection PostgreSQL CI contre le postmaster temporaire `initdb` : deux requêtes SQL valides séparées de cinq secondes; provisioning SQL avec arrêt sur erreur.
- [x] Remplacer les mots de passe fixes du job CI par des credentials DB aléatoires, distincts et masqués pour chaque run.
- [x] Rejouer localement le flux CI des images finales : rôle bootstrap, provisioning runtime/migrator, 24 migrations et health API 200; actionlint sans erreur.
- [ ] Exécuter la CI distante. L'URL confirmée `https://github.com/mamsystemsne-tech/sigasp.git` est configurée comme `origin`, mais `git ls-remote --heads origin` ne retourne aucune branche; aucun run CI n'est disponible.
- [ ] Décider de la purge de l'historique Git local avant première publication : un ancien `JWT_ACCESS_SECRET` non-placeholder était présent dans le `.env` suivi par Git. `.env` est retiré de l'index et la clé locale renouvelée; l'historique conserve encore l'ancienne valeur. Aucun rewrite ni push effectué.
- [ ] Fermer les gates Docker/VM : OS/hôte, domaine/TLS, réseau/proxy, secrets, sauvegardes/RPO-RTO, supervision et responsables d'exploitation.

### Requalification du checkout courant — 27 novembre 2026

- [x] check:no-ts, npm audit (0 vulnerabilite), actionlint 1.7.12, build API/web, unitaires 83/83, web 7/7 et E2E mock 2/2; details et limites dans [le rapport de readiness](./PRODUCTION-READINESS-2026-11-26.md).
- [x] PostgreSQL sur instance jetable : relance active apres un premier appel qui avait ignore 48 tests faute de `RUN_PG_INTEGRATION=true`; resultat retenu 48/48, 0 ignore. E2E reel navigateur/API sur base jetable : 2/2.
- [ ] CI distante et validation Docker/VM toujours ouvertes; ne pas promouvoir en production avant fermeture de ces gates et decision sur le JWT present dans l'historique Git.

- [x] Requalification reexecutee le 27 novembre : `check:no-ts` (96 fichiers), audit npm (0), build, unitaires 83/83, web 7/7, E2E mock 2/2 et integration PostgreSQL 48/48 sur conteneur jetable sans volume; details et limites dans le rapport de readiness.
- Gitleaks `dir` sur la copie de revue : un finding reste ouvert comme faux positif documente dans le vecteur de test public RFC 6238; aucun finding de credential d'application confirme dans ce scan. Voir le rapport de readiness et le baseline securite.

### Gates de packaging et topologie de production — 27 novembre 2026

- [ ] Choisir registre et reference immuable des images : CI construit/scanne seulement des tags locaux `:ci`; Compose construit des tags mutables `:local` et aucun push/flux de promotion n'existe.
- [ ] Valider reverse proxy/TLS et reseau VM : ports Compose bindes a `127.0.0.1`, URL publique web integree au build et origine CORS exacte a configurer.
- [ ] Executer la migration explicitement avant API/web; si volume PostgreSQL existant, appliquer la procedure de transition de roles avec sauvegarde approuvee.
- [ ] Confirmer si PostgreSQL est local au compose (`DATABASE_SSL=false`) ou distant (TLS requis a decider/configurer).

- [ ] Purge Git history before publication: Gitleaks reported 33 commits scanned / 6 findings, while Git has 2 commits on master and 65 across refs (including internal refs); coverage count is not treated as proof of all refs. Confirmed .env JWT appears in c01e9ae (master) and cafe984 (agent snapshot). Four other matches are reviewed test fixtures. A temporary all-ref mirror dry-run removed every reachable root .env object, preserved the current tree outside .env, and left four fixture matches; the shared checkout was untouched. See readiness/security reports.

- [x] Dry-run non destructif de purge en miroir temporaire : arbres `master` hors `.env` preserves, zero objet `.env` atteignable apres filtre, Gitleaks residuel limite aux quatre faux positifs de fixture. Le miroir a ete supprime; aucun changement des refs du checkout principal. Pour une action reelle, exclure les refs internes `refs/agents/*` et `refs/codex/*` et attendre l'autorisation explicite.
