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
- [x] API image non-root + PostgreSQL Compose + healthchecks.
- [x] Runtime API sans privilèges d'élévation, capacités supprimées, système de fichiers en lecture seule et `/tmp` isolé.
- [x] Image PostgreSQL 16 Alpine épinglée par digest; conteneur explicitement exécuté sous `postgres` et testé avec racine read-only, tmpfs dédiés et `no-new-privileges`.
- [x] Construire les images API et migration avec `npm ci`/lockfile et dépendances runtime seules; bases Node 22 distroless épinglées, UID 65532, npm/Corepack absents, SBOM attestées, migration exercée sur PostgreSQL jetable et contrôles CI configurés.
- [x] rôles init DB distincts et job de migration Compose dédié.
- [x] Générer une attestation SBOM BuildKit pour les images API et migration.
- [x] Configurer une gate Trivy CI pour les CVE critiques/hautes corrigibles des images API, migration et PostgreSQL; exécution distante en attente.
- [x] Vérifier en CI et en local V28 la restauration d'un dump PostgreSQL custom dans une base isolée : 23 migrations actives, 43 policies RLS, deux triggers d'audit et refus runtime; aucune sauvegarde de production ni RPO/RTO validé. Voir le [rapport V28](V28-CERTIFICATION-REPORT.md).
- [ ] profils dev/test/prod, sauvegarde/restauration de production chiffrée avec rétention, RPO/RTO et répétition par environnement. PostgreSQL est épinglé et son conteneur est non-root/read-only; la gate Trivy CI bloque les CVE critiques/hautes corrigibles sur les trois images. Les scans locaux sont restés incomplets (erreur de registre puis timeout d'analyse) et la première exécution CI distante ainsi que le nouveau digest PostgreSQL restent à confirmer.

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
- [ ] Ajouter le parcours E2E demande d'achat -> approbation -> réception -> Stock/Lots après l'intégration V23 approuvée; ce parcours n'est pas livré.
- [ ] Définir un objectif de couverture avant d'en faire une gate. Mesure initiale unit-only : 82 tests passés, 32,30 % statements, 33,22 % lignes, 33,54 % branches et 21,57 % fonctions; le rapport n'inclut ni intégration PostgreSQL ni E2E.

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
- [x] Enregistrer les décisions approuvées dans les ADR-0001 à ADR-0013.
- [ ] Rédiger les ADR des arbitrages métier encore ouverts après approbation; ne pas préjuger des règles.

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
- [ ] Décider les règles d'intégration réception-Stock/Lots, dont lignes stockables, emplacement, lots/péremption, précision des quantités et rejeu atomique, avant d'étendre l'API ou le schéma.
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
- [ ] Budgets Procurement, invitations/portail fournisseurs, réception intégrée au stock/Lots et triangulation.

### Lots — traçabilité et rappels
- [x] Configuration produit lot/expiration et lots tenant-scoped avec numérotation unique, idempotence et RLS forcée.
- [x] Références lot dans le ledger et les transferts, solde par lot, transfert multi-lots, vérification de rappel/expiration et concurrence PostgreSQL.
- [x] Rappel irréversible, audit transactionnel, permissions RBAC, routes HTTP, tests unitaires/PostgreSQL et documentation ERD/dictionnaire.
- [x] Contrat OpenAPI des quatre opérations Lots : filtres, dates, balance par emplacement, réponses réelles et sécurité Bearer.
- [x] Auditer les attributs historiques de chaîne du froid et confirmer l'absence d'événements température dans la cible; voir [analyse V25–V27](./V25-V27-DOMAIN-GAP-ANALYSIS.md).
- [ ] Administration des paramètres produit, rappels par Workflow, chaîne du froid et intégration des réceptions fournisseurs.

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
