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

## Qualification complémentaire — 3 décembre 2026
- [x] Exécuter les 6 scénarios E2E API Web contre PostgreSQL 16 Docker sans volume persistant : 6/6 passés; le runner a supprimé son conteneur en fin d'exécution.
- [x] Vérifier la configuration Compose : `docker compose config --quiet`, code retour 0.
- [x] Auditer les dépendances de production verrouillées : `npm audit --omit=dev`, 0 vulnérabilité sur 174 dépendances de production.
- [x] Élaguer le shell UI des entrées Notifications et Paramètres sans source fonctionnelle SIGASP; E2E navigateur vérifie leur absence. `npm run test:web` 25/25, `npm run test:e2e:web` 30/30, `npm run build`, `npm run check:no-ts` et `git diff --check` passent.
- [ ] Rejouer la CI distante après correction locale de `.github/workflows/ci.yml`. La dernière exécution publique du SHA distant `20d2f8fcd639cc3b8eac5e3c6452597cac091424` a échoué au nettoyage des archives Trivy avant les tests PostgreSQL; le détail du journal renvoie 403. Le nettoyage local est non bloquant dans le checkout; publication et validation sur runner Linux restent à faire. Actionlint est indisponible localement.
- [ ] Ne pas déclarer la production GO avant une CI distante verte et les gates d'exploitation et de validation métier listés dans le rapport de readiness.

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
- [x] Contrat OpenAPI complet des 87 opérations HTTP actuellement exposées : Health, Auth, Stock, Transferts, Workflow, Procurement, Lots, Finance et Offline; il ne revendique pas la parité avec les 49 modules source.
- [ ] Inventorier et prioriser les routes cibles non livrées après validation des cas d'usage; l'inventaire des modules source ne constitue pas un contrat d'API et ne permet pas d'inventer les routes attendues.
- [x] Dictionnaire et ERD synchronisés avec le schéma PostgreSQL V22 livré (48 tables); voir V22-02 et V22-04.
- [ ] Valider le dictionnaire et l'ERD métier complets après arbitrage des domaines non livrés.
- [x] Documenter les procédures PostgreSQL de transition des rôles et de sauvegarde/restauration; voir [transition](../operations/POSTGRES-ROLE-TRANSITION.md) et [sauvegarde/restauration](../operations/POSTGRES-BACKUP-RESTORE.md).
- [ ] Exercer ces procédures sur les environnements cibles et approuver sauvegarde chiffrée, rétention, RPO/RTO et bascule par environnement.
- [x] Enregistrer les décisions approuvées dans les ADR-0001 à ADR-0017.
- [ ] Rédiger les ADR des arbitrages métier encore ouverts après approbation; ne pas préjuger des règles.

## Phase 9 — Web/UI/UX
- [x] Gestion Stock versionnée : produits, entrepôts et emplacements; désactivation logique avec gardes sur solde positif et dépendances; migration 202612030002. Qualifiée sur PostgreSQL (26 migrations, intégration 50/50), E2E réel 8/8, E2E mock 32/32, API 85/85, Web 27/27 et builds réussis.
- [x] Fournisseurs : création, édition avec verrou optimiste, désactivation logique et formulaire adapté du pattern `LayoutCard` de `LIBRARY-v0.1.0`; qualifié par unitaires, E2E mock et E2E réel navigateur/API/PostgreSQL.
- [x] Migration fournisseur `202612030001` et audit de conservation des offres historiques vérifiés sur PostgreSQL 16 jetable; les 25 migrations s'appliquent, suite intégration 49/49.
- [ ] Étendre les mutations aux autres modules sous forme d'actions métier adaptées; ne pas exposer de CRUD destructif générique sur les faits Stock/Finance ou historiques append-only.
- [x] Auditer statiquement `C:\LIBRARY`; le demandeur confirme détenir les droits sur Gull et ses assets et autorise explicitement copie, transfert et adaptation.
- [x] Adapter dans `apps/web` le shell Gull (navigation, recherche, menus, RTL et mobile), le cadre de connexion et les assets visuels autorisés; conserver les routes/contrats SIGASP et exclure Prisma, les routes et l'authentification LIBRARY.
- [x] Décider une frontière navigateur→API avec jetons volatils, refresh coalescé et permissions serveur faisant autorité; documenter les risques XSS et la reconnexion après rechargement dans [ADR-0016](../architecture/ADR-0016-web-api-session.md).
- [x] Livrer le premier parcours fondé sur les contrats existants : liste/détail commandes et création de réception Procurement→Stock/Lots; aucune mutation PATCH/DELETE inventée.
- [x] Ajouter une surface Stock en lecture seule : liste paginée des entrepôts filtrable par activité, recherche paginée de produits, solde global à la demande et journal paginé filtré par sens; navigation et requêtes masquées sans `stock:read`. Vérifié par E2E mock et `STOCK_VIEWER` réel contre PostgreSQL 16.16; aucune mutation Stock exposée.
- [x] Ajouter la consultation Transferts (liste paginée/filtrée et détail), Workflow (définitions, échéances et détail/historique d'instance) et Lots (liste filtrée, statuts, expiration et soldes tenant/emplacement) via GET existants; navigation conditionnée par `transfers:read`, `workflow:read` et `lots:read`, sans mutation, rappel ni notification.
- [x] Ajouter la consultation Finance (comptes, budgets, journaux et paiements avec filtres et détails GET) et Offline (terminaux visibles et outbox non acquittée) sous les permissions dédiées; aucune écriture, synchronisation ou acquittement n'est exposé.
- [x] Ajouter la consultation des factures fournisseurs via les routes GET existantes, sous `procurement:invoices:read`, avec filtres commande/statut et détail de rapprochement; la création et l'acceptation d'écart sont ajoutées dans les incréments Web datés ci-dessous.
- [x] Ajouter la consultation des demandes d'achat filtrées, leur détail et la comparaison d'offres via les GET existants sous `procurement:read`; aucune création de demande, soumission ou attribution d'offre dans le Web.
- [x] Ajouter la consultation du répertoire fournisseurs via `GET /procurement/suppliers`, recherche code/nom/e-mail et filtre actif/inactif, sous `procurement:read`; corriger la double transformation du filtre entre le contrôleur et le service sans changement de contrat.
- [x] Compléter la pagination de l'historique des réceptions par commande via le GET existant, sous `procurement:receipts:read`; après une nouvelle réception, recharger la première page.
- [x] Ajouter le répertoire paginé des emplacements Stock avec filtre d'activité via `GET /stock/locations`, sous `stock:read`; conserver le sélecteur d'emplacements de réception existant et n'exposer aucune mutation.
- [x] Ajouter le répertoire paginé metadata-only des clés API via `GET /auth/api-keys` sous `api-keys:manage` (étape consultative initiale, supersédée le 6 décembre 2026 par l’ajout contrôlé des mutations).
- [x] Ajouter la consultation de la politique MFA via `GET /auth/mfa/policy` sous `auth:mfa:manage`; afficher les rôles obligatoires sans formulaire de modification.
- [x] Ajouter la consultation de la file des demandes de récupération MFA via `GET /auth/mfa/recovery-requests` sous `users:mfa:recover`; ne pas exposer la demande ou l'approbation d'un reset sans l'expérience opérateur et la vérification d'identité hors bande.
- [x] Ajouter la consultation du principal courant via `GET /auth/me` sous `auth:read`; afficher uniquement identité, rôles et permissions effectives, sans jeton, secret ni mutation.
- [x] Vérifier l'incrément Web « Mon accès » : `npm run test:web` 24/24, E2E mock 21/21 avec build standalone isolé et `check:no-ts` réussis; cinq tests E2E réels découverts mais non exécutés faute d'environnement PostgreSQL explicitement jetable.
- [x] Ajouter une page d'état de service déclenchée à la demande via `GET /health`; ne transmettre aucun Bearer, ne pas effectuer de polling et restituer l'état documenté API/PostgreSQL.
- [x] Vérifier l'état de service Web : `npm run test:web` 25/25, E2E mock 22/22 avec build standalone isolé, `check:no-ts` réussis; six tests E2E réels découverts mais non exécutés faute d'environnement PostgreSQL explicitement jetable.
- [x] Vérifier l'erreur d'indisponibilité de l'état de service : un E2E mock injecte la réponse HTTP 503 et confirme l'alerte accessible, l'absence de données de succès périmées et le rétablissement du bouton.
- [x] Rejouer les tests Web après le contrôle 503 : `npm run test:web` 25/25, `npm run test:e2e:web` 23/23 et `npm run check:no-ts` passent; aucun E2E PostgreSQL réel n'a été exécuté.
- [x] Vérifier l'accès mobile à l'état des services à 320 px : ouvrir l'écran depuis la navigation mobile, confirmer l'absence de débordement horizontal et exécuter le GET manuel.
- [x] Rejouer la suite Web après le contrôle mobile : `npm run test:web` 25/25, `npm run test:e2e:web` 24/24 et `npm run check:no-ts` passent; validation locale seulement.
- [x] Vérifier le contraste mesurable et le parcours clavier de l'état de service mobile : contenu à 320 px, focus visible du bouton et activation de `GET /health` avec Entrée.
- [x] Rejouer les tests Web après le contrôle d'accessibilité ciblé : `npm run test:web` 25/25, `npm run test:e2e:web` 25/25 et `npm run check:no-ts` passent; aucune revue lecteur d'écran ou conformité WCAG complète n'est revendiquée.
- [x] Vérifier les tableaux Finance à 320 px : leur conteneur conserve le défilement horizontal sans élargir le document; le parcours reste accessible depuis la navigation mobile.
- [x] Rejouer les tests Web après le contrôle Finance mobile : `npm run test:web` 25/25, `npm run test:e2e:web` 26/26 et `npm run check:no-ts` passent; aucun endpoint, permission ou schéma n'est modifié.
- [x] Vérifier la création d'une réception à 320 px depuis la navigation mobile : consultation du détail, saisie des champs contractuels, confirmation et POST mocké sans débordement horizontal.
- [x] Rejouer les tests Web après le parcours Procurement mobile : `npm run test:web` 25/25, `npm run test:e2e:web` 27/27 et `npm run check:no-ts` passent; le POST réel PostgreSQL n'est pas exercé par ce test.
- [x] Vérifier le confinement du défilement horizontal de tous les tableaux Web rendus à 320 px : chaque tableau déborde dans son conteneur `.table-scroll` et le document ne déborde pas; suite E2E mock complète 28/28, `npm run test:web` 25/25, `npm run check:no-ts`, `npm run build` et `git diff --check` passent. Aucun E2E réel PostgreSQL n'est exécuté pour ce contrôle responsive.
- [x] Vérifier la sémantique accessible des tableaux Web rendus : chaque tableau possède une légende accessible et des en-têtes de colonnes non vides déclarés `scope="col"`; contrôle ciblé 1/1, E2E complet 29/29, `npm run test:web` 25/25 et `npm run check:no-ts` réussis. Il ne remplace pas un essai lecteur d'écran ou une revue WCAG complète.
- [x] Vérifier le shell aux frontières CSS 640/900 px : à 640, 641, 900 et 901 px, absence de débordement horizontal et déclencheur de navigation visible jusqu'à 900 px inclus; E2E ciblé 1/1, suite complète 30/30, tests Web 25/25 et `check:no-ts` passent. Validation ciblée seulement, sans prétendre couvrir tous les viewports.
- [x] Corriger le démarrage Web local lorsque Next ne charge pas les fichiers `.env` du monorepo : défaut localhost uniquement en développement; garder l'URL explicite obligatoire en production et documenter la racine `apps/web`.
- [x] Ajouter tests web Node sur client Bearer/rotation, receiver `fetch`, erreurs, lecteurs Stock (entrepôts/emplacements/produits/mouvements/solde), politique MFA, clés API, Transferts/Workflow/Lots/Finance/Offline et Procurement (fournisseurs, réceptions, demandes/offres, factures), validation et idempotence; 19/19 tests passent.
- [x] Vérifier build API/Next, `check:no-ts` et E2E Playwright contre mock API; 17/17 tests couvrent login/MFA, permissions, réception idempotente et pagination d'historique, consultations Stock (entrepôts et emplacements paginés/filtrés, catalogue/solde/journal), politique MFA et clés API en lecture seule, Transferts/Workflow/Lots/Finance/Offline et Procurement (fournisseurs/demandes/offres/factures), stockage volatil, recherche, modes de navigation, RTL et tiroir mobile.
- [x] Adapter sélectivement les tokens et états CSS Gull au shell SIGASP, sans embarquer Tailwind ou les assets/styles inutilisés; documenter l'image standalone et les ports dans [ADR-0017](../architecture/ADR-0017-deployable-mvp-packaging.md).
- [x] Valider les parcours navigateur contre NestJS/PostgreSQL jetable avec CORS local et rôles/permissions réels : 3/3 E2E passent, dont réception/rejeu idempotent et lecture de son historique paginé, répertoires fournisseurs, demandes/offres, factures et clés API sans mutation Web, absence de lecture clés API pour `STOCK_VIEWER`, consultation paginée/filtrée des entrepôts et emplacements et consultations Stock/Transferts/Lots, lecture Workflow, Finance et Offline; le stack MVP persistant n'est pas utilisé. Suite PostgreSQL : 48/48 après les 24 migrations actives.
- [x] Ajouter une CSP de production par nonce avec `strict-dynamic`, `connect-src` limité à l'origine API configurée et en-têtes HTTP complémentaires; rendre les routes dynamiques et vérifier nonce par réponse, propagation aux scripts et absence de violation CSP dans les 3 E2E mock. Image web construite puis testée en UID 65532, read-only, sans capacités et sans URL API runtime; GET et login mock répondent 200 sans violation CSP. En développement seulement, les exceptions styles inline/`unsafe-eval` sont activées pour Next/Turbopack.
- [x] Étendre l'audit de contraste Playwright aux nœuds texte, champs, placeholders et indicateurs de focus visibles des états UI visités; `npm run test:e2e:web` passe 3/3 avec seuils 4,5:1 (texte courant), 3:1 (grand texte) et au moins 3:1 pour les indicateurs de focus ciblés. Les fonds image et opacités de groupe non mesurables sont explicitement exclus; voir [ADR-0016](../architecture/ADR-0016-web-api-session.md).
- [ ] Vérifier CORS, TLS et comptes/permissions dans l'environnement cible; le test local ne certifie pas la configuration de production.
- [ ] Valider la CSP nonce et la revue XSS dans l'environnement cible, mesurer la charge SSR et définir le cache du reverse proxy/CDN; compléter la revue d'accessibilité et la validation visuelle responsive. Les E2E locaux vérifient noms/états requis des champs, erreurs `role="alert"`, succès `role="status"`, contraste des contenus mesurables, indicateurs de focus clavier (contour global et champ de recherche, contraste calculé >= 3:1), focus des dialogues et menus avec Échap, hiérarchie Connexion/MFA et absence de violations CSP. Ces assertions DOM ne constituent pas une revue avec lecteur d'écran, une revue WCAG complète ni une revendication d'équivalence pixel par pixel.
- [x] Livrer les consultations Web Transferts, Workflow, Lots, Finance et Offline par contrats GET existants avec permissions dédiées; tests mock et PostgreSQL réels passés.
- [ ] Étendre l'interface aux autres ressources API par contrats GET et permissions vérifiés. Les mutations Transferts et Workflow sont maintenant exposées via commandes existantes et gardes serveur; Lots, Finance et Offline restent en lecture seule. Triangulation reste bloquée : l'API ne contient qu'un module squelette sans contrôleur ni contrat GET.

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
- [x] Scanner le tag PostgreSQL personnalisé réellement référencé par la CI : `sigasp-postgres:ci` (`sha256:bf3019ebcd414781056966eee19f66a6b64e67bd450707cd917341602bac0f87`) passe Trivy 0.76.2 épinglé le 1er décembre 2026, code 0, sans finding CRITICAL/HIGH corrigible. L'image amont PostgreSQL 16.16 (`sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d`) avait un résultat différent; aucun digest CI n'a été changé. Le scan du run CI distant [#46545247392](https://github.com/mamsystemsne-tech/sigasp/actions/runs/46545247392) passe également; le run a ensuite échoué au nettoyage, et les tests suivants sont ignorés (voir l'entrée ci-dessous).
- [ ] Obtenir une CI distante entièrement verte : le 1er décembre 2026, le premier run `master` a passé builds, smokes et scan Trivy, puis échoué à l'étape de nettoyage du cache Trivy (`Permission denied` sur des fichiers créés root); les tests suivants ont été ignorés. Correctif local dans `.github/workflows/ci.yml`, pas encore poussé. Voir le [rapport de readiness](./PRODUCTION-READINESS-2026-11-26.md).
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

## Increment Web Transferts - 4 decembre 2026
- [x] Ajouter la creation Web via `transfers:create`, avec references actives Stock/Lots et formulaire reutilisable LIBRARY.
- [x] Exposer execution et annulation selon les permissions dediees, avec confirmation explicite et rafraichissement serveur.
- [x] Verifier `npm run build`, `npm run check:no-ts`, `npm run test:web` (28/28), `npm run test:e2e:web` (32/32) et `git diff --check`.
- [x] Reconstruire l'archive MVP; verifier la presence du formulaire et l'absence de secrets `.env` (seuls `.env.example` sont inclus).
- [x] E2E navigateur/API/PostgreSQL reel pour create/cancel Transferts, create/recall Lots, budget Finance et transition Workflow; 12/12 sur PostgreSQL 16 jetable apres 26 migrations.
- [ ] Lots (hors create/recall), Finance (hors creation budget) et Offline restent en lecture seule; leurs autres mutations necessitent regles metier et qualification adaptee.

## IncrÃ©ment Web Workflow â€” 4 dÃ©cembre 2026
- [x] Ajouter une transition au dÃ©tail d'instance uniquement si le graphe courant, `workflow:transition`, la permission de l'arÃªte, l'identitÃ© du demandeur et l'affectation courante la rendent admissible cÃ´tÃ© interface.
- [x] Soumettre le motif et une clÃ© d'idempotence au contrat POST existant; le serveur revalide toutes les contraintes et rafraÃ®chit le dÃ©tail aprÃ¨s succÃ¨s.
- [x] VÃ©rifier `npm run build`, `npm run check:no-ts`, `npm run test:web` (29/29), `npm run test:unit` (85/85), `npm run test:e2e:web` (33/33) et `git diff --check`.
- [ ] E2E navigateur/PostgreSQL des transitions reste a qualifier; la commande UI est couverte par un E2E mock navigateur.
- [x] Formulaires de definition immuable, creation directe d'instance, affectation et delegation ajoutes le 6 decembre; E2E mock complet 39/39. Aucun endpoint de recherche d'utilisateurs n'existe : le responsable est saisi par UUID puis verifie par l'API.


## Increment Web Lots - 4 decembre 2026
- [x] Ajouter la creation idempotente depuis les produits actifs deja suivis par lot; rendre la date d expiration obligatoire seulement lorsque le produit l exige.
- [x] Exposer le rappel uniquement sous lots:recall, avec motif obligatoire et rappel de son caractere irreversible; rafraichir la liste apres succes.
- [x] Ajouter les contrats client create/recall; build, check:no-ts, Web 30/30, API unit 85/85 passent apres implementation.
- [ ] Ajouter E2E mock et navigateur/PostgreSQL pour create/recall et essais d echec de validation; le parcours Lots de mutation n est pas encore E2E qualifie.

## Increment Web Finance Budget - 4 decembre 2026
- [x] Ajouter le formulaire de creation pour budget de compte expense avec dates, montant decimal chaine, et comptes actifs charge.
- [x] Reutiliser POST /finance/budgets; aucune edition/suppression, car les budgets sont immuables dans le domaine.
- [x] Build, Web 31/31, API unit 85/85 et E2E mock navigateur cible 1/1 passent.
- [ ] E2E navigateur/PostgreSQL et verification RBAC reelle du manager Finance restent a executer.

## Qualification reelle mutations Web - 4 decembre 2026
- [x] Lancer 12 scenarios navigateur/API contre PostgreSQL 16 jetable; 26 migrations appliquees; les commandes Transferts, Workflow, Lots et Finance sont couvertes contre leurs routes reelles.
- [x] Corriger le filtre Lots apres rappel pour montrer le lot dans le statut recalled; regler AUTH_LOGIN_ACCOUNT_LIMIT du seul runner E2E afin que la suite se termine sans le 429 artificiel.
- [x] Verifier la suppression du conteneur PostgreSQL de qualification et de son volume anonyme apres le run.
- [ ] CI distante, promotion d image, qualification VM/TLS/secrets, sauvegarde/restauration et approbations/exploitation restent ouverts.


## Web Procurement - creation des demandes - 4 decembre 2026
- [x] Ajouter un formulaire multi-ligne reutilisant `LibraryFormPanel` et les champs UI partages; lier un produit actif si le compte possede `stock:read`, fixer l'unite au produit et expliquer la reception non stockable sans association.
- [x] Utiliser le POST existant `procurement/requests` sous `procurement:requests:create`; quantites/prix en chaines decimales; cle idempotence stable pour un payload inchange apres erreur; rafraichir le registre apres creation.
- [x] Valider API reelle et refus RBAC 403 sur PostgreSQL 16 jetable (26 migrations), integration 50/50, E2E reel 13/13, E2E mock 36/36, Web 32/32, API unit 85/85, build et check:no-ts.
- [x] Deposer une offre et attribuer une offre soumise depuis le detail: permission `procurement:award`, confirmation explicite, idempotence, commande creee et refus serveur si un Workflow lie n'est pas approuve.
- [ ] CI distante, TLS/CORS, deploiement VM, secrets, sauvegarde/restauration et exploitation restent ouverts.


## Procurement Web - depot d'offres (4 decembre 2026)

Le formulaire de depot est ajoute au detail d'une demande ouverte pour les roles autorises. Il charge les fournisseurs actifs non encore sollicites, conserve les prix en chaines decimales, envoie une cle d'idempotence et rafraichit le detail/comparatif apres succes. La route et les controles serveur existants sont reutilises; aucune route ni migration n'est ajoutee. `npm run test:web` passe 33/33 et `npm run test:e2e:web` passe 36/36, dont creation et depot mock. L'E2E PostgreSQL reel a revele un fixture sans fournisseur actif; le setup a ete corrige pour l'activer explicitement, mais la requalification reste a executer car Docker n'est pas demarre. L'attribution et le workflow d'approbation restent a trancher/implementer avant ouverture de ce parcours.


## Procurement Web - offres et attribution qualifiees (6 decembre 2026)

Le detail Web gere maintenant le depot d'offres et l'attribution. Une approbation Workflow est exigee par le serveur lorsqu'une instance est liee a la demande; sans instance liee, `procurement:award` autorise l'attribution. Cette regle suit le service existant et son controle conditionnel; elle doit rester visible dans le statut/detail et dans les preuves. La confirmation avertit que l'action emet une commande et ecarte les autres offres. Requalification: PostgreSQL 16 frais, 26 migrations, E2E reel 13/13; integration 50/50 sur base vierge; Web 34/34, E2E mock 36/36, unitaires API 85/85, build, check:no-ts, audit npm 0 vulnerabilite, diff check.

## Defauts reproductibles corriges (6 decembre 2026)

- Les fixtures E2E ne reutilisent plus le fournisseur global desactive par un autre test; le scenario active son propre fournisseur.
- Les patterns HTML de codes fournisseur, produit et demande echappent le tiret pour respecter la syntaxe RegExp v des navigateurs Chromium recents. Le navigateur ne signale plus le pattern invalide et les parcours create/edit stock passent dans la suite.
- Les suites PostgreSQL sont executees sur une base vierge distincte, car les compteurs persistants du throttler peuvent contaminer les tests suivants.

## Gate CI distante - recontrole 6 decembre 2026

`git ls-remote --heads origin` retourne `master` et le SHA correspond a `HEAD`. Le checkout porte encore des changements staged, unstaged et nouveaux; aucun run CI ne couvre ces changements tant qu'ils ne sont pas publies. Gate production toujours ouvert.

## Finance Web - paiement et contre-ecriture (6 decembre 2026)
- [x] Ajouter creation de paiement avec comptes filtres par sens, budget depense optionnel, montant decimal textuel et idempotence.
- [x] Ajouter la contre-ecriture des seuls paiements comptabilises, sous permission dediee, avec date, motif et confirmation explicite.
- [x] Corriger l'acceptation Zod du query `active` en bool ou texte, garder la representation OpenAPI textuelle; pas de migration.
- [x] Qualification locale : E2E PostgreSQL reel 14/14, E2E mock 37/37, Web 35/35, API unit 85/85, build et check:no-ts.
- [ ] Integration PostgreSQL consolidee : run actuel invalide par setup disposable sans grants/seeds complets (17 echecs, 12 passes, 21 ignores); reexecuter via runner officiel qualifie.
- [ ] CI distante, VM/TLS/CORS, sauvegarde-restauration et exploitation restent ouverts.

## Web Workflow - definitions, instances, affectations (6 decembre 2026)
- [x] Formulaire de graphe immuable conforme au schema existant; ajoute/retrait de transitions et separation des taches explicite.
- [x] Creation directe d'instance pour types non reserves aux commandes metier; creation idempotente avec cle aleatoire.
- [x] Affectation/reaffectation et delegation via routes existantes, raison requise, echeance uniquement pour affectation; permissions UI et API restent autoritaires.
- [x] E2E mock cible cree definition, instance et affectation (1/1); test API client couvre les quatre contrats POST.
- [x] Route tenant-scoped GET /workflows/instances/:id/assignment-candidates et select Web: candidats actifs eligibles selon l'etat courant, separation des taches conservee; max 200 et donnees minimales. Le POST revalide l'eligibilite.
- [ ] Requalifier E2E navigateur/PostgreSQL et CI distante.

## Web Finance - comptes et journaux (6 decembre 2026)
- [x] Creation de compte immutable sous `finance:accounts:create`.
- [x] Creation d'ecriture balanced debit/credit sous `finance:journals:create`; montant texte, totaux BigInt exacts, validation locale et serveur, cle d'idempotence changee quand le contenu change.
- [x] Routes existantes; aucune migration. E2E mock cible compte+journal 1/1; test contrat client ajoute.
- [ ] Ajouter E2E reel PostgreSQL et reexecuter integration avec runner correctement provisionne.

## Web Offline - gestion des terminaux et outbox (6 decembre 2026)
- [x] Enregistrer un terminal avec UUID genere dans le navigateur sous `offline:devices:manage`; l'API lie le terminal au compte et impose `ORG_ADMIN`.
- [x] Revoquer un terminal depuis la liste avec confirmation explicite; l'API rend la revocation terminale et idempotente.
- [x] Acquitter les evenements affiches jusqu'au dernier ID charge pour le terminal personnel; confirmation explicite, rafraichissement de l'outbox, autorite API conservee.
- [x] Reutiliser `LibraryFormPanel`, `TextField`, `Button`, `AlertMessage` et `DataTable`; aucune route ni migration ajoutee.
- [x] Contrats API client Web 37/37, E2E cible Offline 1/1, build, check:no-ts et diff check passent.
- [ ] Synchronisation en lot reste a implementer par commande metier; payloads Stock, Procurement et Finance ne sont pas interchangeables et aucune UI ne doit inventer leurs schemas. E2E navigateur/PostgreSQL reel et requalification complete apres cette tranche restent a executer.

Requalification finale de cette tranche (6 decembre): `npm run test:web` 37/37; `npm run test:e2e:web` 39/39; `npm audit --audit-level=low` 0 vulnerabilite; `npm run build`, `npm run check:no-ts` et `git diff --check` passent; archive ZIP reconstruite. Le test PostgreSQL reel Offline n'a pas ete execute.

## Web Procurement - acceptation des ecarts de facture (6 decembre 2026)
- [x] Ajouter l'acceptation d'une facture `exception_pending` uniquement si son Workflow lie est `approved`, avec permission `procurement:invoices:exceptions:accept` et confirmation explicite.
- [x] Reutiliser le POST existant `procurement/invoices/:id/accept-exception`; aucune migration ni changement OpenAPI.
- [x] Test API client, E2E mock cible 1/1, tests Web 37/37, build, check:no-ts et diff check passent.
- [ ] E2E PostgreSQL reel et refus RBAC/conflit d'etat dans le navigateur a qualifier.

## Web Stock - mouvements append-only (6 decembre 2026)
- [x] Exposer le POST existant `stock/movements` sous `stock:create` avec selection produit/emplacement, sens, quantite entiere, reference, motif et cle d'idempotence.
- [x] Afficher la saisie de lot seulement pour les produits suivis par lot; filtrer lots actifs non expires, laisser l'API verifier soldes, statut lot et concurrence.
- [x] Formulaire reutilise LIBRARY; contrat client et E2E mock cible 1/1; tests Web 38/38, build, check:no-ts et diff check passent.
- [ ] E2E navigateur PostgreSQL reel et requalification complete restent a executer.

Requalification finale combinee au 6 decembre 2026 : `npm run test:e2e:web` 41/41; `npm run test:web` 38/38; `npm run build` passe (98 fichiers API JavaScript controles et Next production compile); `npm run check:no-ts` passe; `npm audit --audit-level=low` trouve 0 vulnerabilite; `git diff --check` passe. Le ZIP a ete reconstruit apres les ajouts. Les tests des nouvelles mutations restent mockes; aucun E2E PostgreSQL reel n'a valide les mutations stock mouvement, acceptation facture, stock masters, Workflow definition/assignment, Finance compte/journal, Offline registration/revocation/ack dans cette derniere tranche.

## Audit de couverture API/Web - reste a implementer pour la couverture exhaustive
- `POST /procurement/invoices` existe déjà dans l'API et est désormais exposé dans le Web par sélection de commande/lignes, prix et quantités décimales, Workflow fournisseur optionnel, avec idempotence. La validation rapprochement/réceptions et le rattachement transactionnel du Workflow restent autoritaires côté API.
- `POST /offline/sync` : synchronisation idempotente par lot; concevoir un parcours distinct par commande Stock, Procurement et Finance, avec retours par operation.
- Auth administration restante: finaliser les E2E navigateur/PostgreSQL des mutations Web, definir la procedure d'identification et de remise hors bande, et qualifier Vercel/VM/TLS/secrets/restauration/exploitation. Les parcours Web du repertoire, des recoveries MFA et mot de passe, de la politique MFA, du provisionnement utilisateur et des cles API sont implementes; voir les addenda ci-dessous.
- La qualification distante CI, E2E PostgreSQL reel pour chaque nouvelle mutation Web, et les gates VM/TLS/secrets/restauration/exploitation demeurent separes des tests mock locaux.

## Auth Web - provisionnement utilisateur (13 décembre 2026)
- [x] Exposer `POST /auth/users` derrière `users:create` et réutiliser le schéma API des 7 rôles acceptés; aucune mutation serveur/schéma n'a été ajoutée.
- [x] Utiliser les composants LIBRARY; confirmer le mot de passe initial côté navigateur, ne rien envoyer sur mismatch, effacer les champs après succès, puis afficher la valeur en mémoire une fois pour la remise hors bande; effacement explicite, après 60 secondes ou au changement d'écran. Le serveur ne renvoie jamais le mot de passe.
- [x] API client 40/40; E2E ciblés création+restriction RBAC 2/2; cas création/mismatch et affichage temporaire repasse 1/1; E2E mock complet courant 45/45. API unit 85/85, build, check:no-ts et audit npm 0.
- [ ] Ajouter un répertoire GET tenant-scoped avec pagination pour choisir les cibles MFA/password; décider d'un workflow de remise hors bande et qualifier création navigateur/PostgreSQL.

## Web Procurement - création de facture fournisseur (13 décembre 2026)
- [x] Exposer la route existante `POST /procurement/invoices` sous `procurement:invoices:create`; charger les commandes et lignes avec permissions `procurement:orders:read`.
- [x] Sélectionner les lignes facturées, préserver quantité/prix comme chaînes décimales, proposer uniquement les définitions Workflow `SUPPLIER_INVOICE` lorsque `workflow:read` est présent, et lier la création à une clé d'idempotence stable pendant les retries inchangés.
- [x] Réutiliser les composants LIBRARY; contrat API client validé, E2E ciblé 1/1 et suite E2E mock complète 43/43, tests Web 39/39, tests unitaires API 85/85, build, check:no-ts et audit npm 0.
- [ ] E2E navigateur PostgreSQL réel pour facture exacte, excès quantité/prix, workflow manquant/requis, replay idempotent et conflit concurrent; CI distante sur le commit de livraison.

## Auth Web - cycle de vie des cles API (6 decembre 2026)
- [x] Creer une cle avec 1-20 scopes selectionnes dans les permissions effectives, duree 7/30/90 jours, mot de passe courant et code MFA/secours.
- [x] Afficher le bearer secret une seule fois dans l'etat memoire du formulaire, effacer cet etat a la fermeture; aucune lecture/liste ne renvoie le secret.
- [x] Revoquer avec mot de passe + MFA et confirmation explicite; la liste affiche ensuite la metadata de revocation.
- [x] Reutiliser les POST Auth existants; API client contrat valide, E2E cible 1/1, Web 39/39.
- [ ] Ajouter qualification PostgreSQL reelle (step-up, permission/scopes refuses, secret une fois) et reexecuter CI distante.

Qualification finale de la tranche Clés API Web, 6 décembre 2026 : Web 39/39, E2E mock 42/42, API unit 85/85, build/check:no-ts, audit npm 0 finding, diff check et ZIP vérifié (397 entrées, sans `.env` secret). La première suite E2E complète a exposé une assertion devenue obsolète avec l'activation des mutations; corrigée et suite complète repassée. PostgreSQL réel et CI distante restent ouverts.

Correction de couverture audit (13 décembre 2026) : `POST /procurement/invoices` et son schéma OpenAPI existaient déjà; l'entrée le présentant comme route manquante est supprimée. Le besoin résiduel est la qualification Web/PostgreSQL réelle, pas la création d'un contrat ou d'une règle métier nouvelle.

### Auth utilisateurs � 13 d�cembre 2026
- `GET /auth/users` pagin�/filtrable, n�cessite `users:read`; lecture et comptage dans transaction tenant-scoped read-only. Retourne seulement des m�tadonn�es utilisateur et les r�les.
- UI Web: r�pertoire pagin�, recherche nom/e-mail et filtre actif, avec contr�le RBAC. Aucune migration; rollback applicatif par retrait de l��cran et du contrat/route.
- Reste � couvrir avec PostgreSQL r�el: isolation RLS positive/n�gative, agr�gation des r�les et filtres via test d�int�gration d�di�.

Mise � jour de preuve (13 d�cembre 2026) : les 50 tests PostgreSQL (10 fichiers) passent sur PostgreSQL 16 jetable; l'E2E Web/API r�el passe 15/15 apr�s 26 migrations et inclut la nouvelle vue Auth. Le filtre `isActive` est test� avec le bool�en transform� par le pipe HTTP et avec une cha�ne de requ�te r�elle. Les 5 s�lecteurs E2E r�els devenus ambigus avec les formulaires multi-domaines ont �t� born�s au panneau/table concern�s; test r�el complet repass�.

## Web Offline batch sync - 13 decembre 2026
- [x] Ajouter un editeur de lot JSON base sur POST /offline/sync, avec terminal personnel actif, commandes filtrees par permissions, validation locale UUID/contiguite/max 100 et reprise du meme lot apres erreur ou traitement partiel.
- [x] Exposer lastReservedSequence dans la liste des terminaux; aucune migration/schema requise.
- [x] Ajouter un E2E Web du lot valide et une assertion PostgreSQL integration sur les sequences exposees.
- [ ] Executer la qualification PostgreSQL et E2E reelle apres cette tranche; verifier la CI distante et les gates de deploiement.
Qualification du lot Offline (13 decembre 2026): suite E2E mock complete 47/47, tests Web 41/41, unitaires API 85/85 et integration PostgreSQL 16 50/50 passent. Le parcours batch UI cible reste a valider avec le runner navigateur/API reel et la CI distante; aucune validation de deploiement VM n'est revendiquee.
Qualification environnement local isole - 16 decembre 2026
- [x] Corriger la construction PostgreSQL: epingler BusyBox et busybox-binsh `1.37.0-r34`, OpenSSL `3.5.10-r0` et libxml2 `2.13.9-r5`.
- [x] Demarrer le Compose isole `sigasp-mvp-recovery`; appliquer 26 migrations, seed et bootstrap admin sans toucher au volume historique.
- [x] Valider les healthchecks API/Web/PostgreSQL, login, `/auth/me` et logout; API health database up et Web HTTP 200.
- [x] Rejouer `npm run build`, `npm run check:no-ts` et `npm run test:unit` (85/85); `docker compose config --quiet` passe.
- [ ] Executer Trivy et CI distante sur l'image PostgreSQL mise a jour.

Uniformisation des profils `.env` - 17 decembre 2026
- [x] Inventorier les quatre fichiers `.env` actifs et regrouper leurs parametres.
- [x] Preserver les valeurs locales ignorees par Git; les profils hote et Compose gardent hotes, ports et origines distincts.
- [x] Aligner les exemples racine et Next.js et documenter les profils dans [ENVIRONMENT-PROFILES](../operations/ENVIRONMENT-PROFILES.md).
- [ ] Rejouer `docker compose config --quiet` sur les fichiers reformates quand Docker Desktop sera disponible; le moteur etait arrete durant cette verification.


## Auth user directory CRUD � 17 December 2026
- [x] Add PATCH /auth/users/:userId for display name and active status; protect with users:update and expectedVersion.
- [x] Increment the user version, tenant-scope in Knex transaction, append an audit event, and revoke sessions/refresh tokens on deactivation.
- [x] Deny self-deactivation and deactivation of the last active tenant administrator; leave email and role assignment immutable.
- [x] Add Web controls, a deactivation confirmation, API client test and mock browser test.
- [x] Complete disposable PostgreSQL integration, apply the migration to the persistent local MVP profile, and run full local regression gates (87 API unit, 42 Web, 47 mock E2E, 51 PostgreSQL integration). Production remains NO-GO until remote CI and deployment/security gates close.


## Vercel target update - 17 December 2026
- [x] Record the new production target and separate apps/web Next.js and apps/api NestJS Vercel projects; add ADR-0018 and the Vercel runbook.
- [x] Keep Next standalone output for Docker only and use Vercel-native builds when VERCEL is set.
- [ ] Link the already-published Git repository to Vercel; configure/protect production branch; provision external PostgreSQL and production secrets; approve domains/CORS, migrations, backup/restore, plan cost, and observability before deployment.


Qualification locale mise a jour - 17 Dec 2026: build standard et build Web avec VERCEL=1 passes; check:no-ts passe; API unit 87/87; Web 42/42; E2E mock 47/47; integration PostgreSQL 51/51 sur PostgreSQL 16 jetable; npm audit --omit=dev: 0 vulnerabilite; profil MVP persistant: 27 migrations completees. Le run CI GitHub #9 du commit publie 5d3b4d6 echoue sur krb5-libs 1.22.3-r0 (CVE-2026-137717 HIGH); correctif 1.22.4-r0 ajoute au Dockerfile PostgreSQL et reconstruit localement. Commit 91624c6 pousse; run GitHub Actions #10 vert 36/36 etapes, incluant Trivy. Le deploiement Vercel n'est pas lie a ce checkout.

CI distante - 17 decembre 2026: run #10 du commit 91624c690b4e46d1fb029ee851b28da81ae436e4 vert 36/36; scan Trivy inclus. Reste le compte/projets Vercel, le PostgreSQL de production, ses secrets, domaines/CORS, operations backup/restore/RPO/RTO et observabilite.

Qualification revalidee le 23 decembre 2026: HEAD et origin/master sont a d67d5e751150affff4ffddfcc9531d365f5c05a9; CI run #11 vert 36/36. Le stack sigasp-mvp-recovery est healthy et le login local, /auth/me/ORG_ADMIN et logout sont confirmes. Les profils npm run dev (.env, DB hote 5432) et MVP Docker (.env.mvp.local, ports 30010/30011/55432) sont distingues dans le README. Aucun projet Vercel n'est lie; gates courantes dans [REQUALIFICATION-LOCAL-VERCEL-2026-12-23](REQUALIFICATION-LOCAL-VERCEL-2026-12-23.md).
Gate image PostgreSQL reouverte le 23 decembre 2026: run CI #12 echoue au build car les anciennes versions epinglees ne sont plus indexees par Alpine v3.24. Nouveau pin `busybox`/`busybox-binsh` 1.37.0-r35 et `krb5-libs` 1.22.5-r0; build force sans cache reussi localement. Trivy et run CI suivant requis avant cloture. Preuves dans [la requalification](REQUALIFICATION-LOCAL-VERCEL-2026-12-23.md).
Cloture gate image du 23 decembre: run #13 sur d8f2497 passe 36/36, dont build PostgreSQL et Trivy. Le scan local Trivy 0.76.2 de PostgreSQL Alpine 3.24.4 ne rapporte aucun finding CRITICAL/HIGH avec `--ignore-unfixed`. Les anciens pins ayant cause l'echec du run #12 ont ete remplaces. Les gates de compte/projets Vercel et exploitation production restent ouvertes.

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

## Auth Web - password recovery (24 December 2026)
- [x] Expose the existing protected issue endpoint under `users:recover`; require current password and an operator acknowledgement of out-of-band identity verification.
- [x] Display the one-use 256-bit token once in volatile UI state and show its 15-minute expiry and out-of-band delivery requirement; no URL or persistent browser storage is used.
- [x] Add public completion from the login screen with token and password confirmation; send no Bearer token, preserve MFA and leave throttling, token consumption, session revocation and audit to the API.
- [x] No endpoint, schema, migration or OpenAPI changes; ADR-0007 remains authoritative.
- [x] Local validation: Web 45/45, browser mock E2E 50/50, API unit 88/88, API/Web build, check:no-ts, production dependency audit (0 vulnerabilities), and diff check.
- [ ] Real-PostgreSQL browser coverage, remote CI for this worktree, and approved/evidenced identity-verification and out-of-band delivery procedure remain open.
