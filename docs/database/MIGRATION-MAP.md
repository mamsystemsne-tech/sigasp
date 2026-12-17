# Plan de consolidation des migrations

## Référentiels Stock — 3 décembre 2026
La migration forward-only `202612030002_stock_master_crud.js` ajoute la
version optimiste aux entrepôts et emplacements et trois permissions dédiées
pour modifier/désactiver les produits, entrepôts et emplacements. Les codes
restent immuables; la désactivation est logique et soumise aux gardes de solde
positif / emplacements actifs. `down` n'est destiné qu'à une base jetable.

## Extension fournisseur — 3 décembre 2026
La migration forward-only `202612030001_procurement_supplier_crud.js` ajoute
`version` et `updated_at` à `procurement_suppliers` et ajoute les permissions
`procurement:suppliers:update`/`procurement:suppliers:delete` pour
`ORG_ADMIN` et `PROCUREMENT_MANAGER`. PATCH vérifie une version attendue et
conserve le code; DELETE désactive logiquement. Les références historiques
restent intactes. Vérifiée après les 24 migrations précédentes sur PostgreSQL
16 jetable (25 migrations appliquées, suite d'intégration 49/49). `down` n'est
prévu que pour une base jetable.

## Historique source
Les 51 fichiers originaux sont archivés dans `docs/source/historical-migrations/`. Ils sont des sources d'analyse seulement. Ils ne sont pas inclus dans `src/database/migrations` et ne doivent pas être lancés sur une base neuve.

## Collisions identifiées
- `202604060001`: `add_purchase_requests` / `add_saas_features`
- `202605170001`: `fix_alerts_type_constraint` / `reconcile_documents_schema`
- `202605180001`: `add_refresh_token_hash_rls_policy` / `add_tenant_id_to_purchase_request_suppliers`

## Procédure de consolidation
1. Créer une base temporaire isolée et restaurer une copie anonymisée de la base source si disponible.
2. Exécuter les migrations source dans leur ordre réel validé par `knex_migrations`; ne pas déduire l'ordre uniquement du nom.
3. Capturer `pg_dump --schema-only`, contraintes, index, policies RLS, triggers, fonctions et vues.
4. Comparer avec les migrations source et l'inventaire des tables; documenter les écarts.
5. Définir un schéma canonique cible, puis écrire des migrations neuves, séquentielles, atomiques et testées.
6. Écrire scripts de backfill idempotents et contrôles de comptage/solde.
7. Répéter sur clone; mesurer durée/verrous; préparer sauvegarde, fenêtre, rollback/forward-fix.
8. Ne basculer qu'après validation métier et sécurité.

## Migration initiale neuve
`202611060001_platform_foundation.js` crée seulement tenants, users et audit_logs avec RLS de base. Les autres tables doivent être ajoutées après validation du dictionnaire cible.

## Premier domaine cible
`202611130001_stock_foundation.js` ajoute le catalogue minimal `products` et le registre append-only `stock_entries`, avec contraintes tenant, RLS forcée, idempotence et verrouillage des mouvements. Cette migration cible la fondation SIGASP V2; elle ne réutilise ni ne rejoue les migrations archivées. Voir [STOCK-FOUNDATION](STOCK-FOUNDATION.md).

`202611130002_auth_rbac.js` ajoute le catalogue global des permissions/rôles et les tables tenant-scoped `user_roles`, `auth_sessions` et `refresh_tokens` avec RLS forcée. Elle dépend de la contrainte unique `(tenant_id, id)` sur `users` introduite par la migration Stock. Voir [AUTHENTICATION-RBAC](../security/AUTHENTICATION-RBAC.md).

`202611140001_stock_locations.js` ajoute les entrepôts, emplacements et la
référence nullable `stock_entries.location_id`. Les tables ajoutées ont une RLS
forcée et des clés étrangères composites tenant-scoped. L'emplacement virtuel
`LEGACY/UNALLOCATED` préserve les soldes historiques sans localiser les faits
append-only existants. La migration a passé les tests PostgreSQL d'intégration
et un cycle `down/up` sur la base jetable dédiée au lot.

`202611140002_stock_transfers.js` ajoute les commandes et lignes de transfert,
les permissions RBAC dédiées et les garde-fous PostgreSQL sur l'idempotence,
les lignes immuables et les transitions d'état. Elle impose les FK composites
tenant/entrepôt/emplacement/produit, la RLS forcée et au moins une ligne par
transfert. Son cycle `down/up` est validé sur PostgreSQL jetable.

`202611140003_workflow_core.js` ajoute les définitions tenant-scoped,
transitions contrôlées par permissions, instances versionnées et actions
append-only, avec RLS forcée et séparation des tâches. Il introduit le rôle
`WORKFLOW_MANAGER`; les transferts peuvent lier une définition d'approbation et
garder l'exécution bloquée tant que son instance n'est pas approuvée. Le cycle
`down/up` a été validé sur PostgreSQL jetable.

`202611140004_procurement_core.js` ajoute les fournisseurs, demandes d'achat,
lignes, offres et lignes d'offre tenant-scoped, les permissions et le rôle
`PROCUREMENT_MANAGER`. Les offres sont comparées avec des montants PostgreSQL
précis; une demande peut lier atomiquement son approbation Workflow, exigée
avant attribution. RLS forcée, lignes immuables, idempotence et verrouillage
des attributions sont couverts par tests PostgreSQL. Son cycle `down/up` a été
validé sur la base jetable dédiée.

`202611140005_lot_traceability.js` ajoute les indicateurs de suivi par lot et
d'expiration sur les produits, la table `product_lots`, les références
nullable `lot_id` du ledger et des lignes de transfert, ainsi que les
permissions Lots. Les FK composites, RLS forcée, l'immutabilité des lots
(rappel seul), l'idempotence et les gardes de mouvement/transfert expiré ou
rappelé sont validés sur PostgreSQL jetable. Le cycle `down/up` a également
été exercé sur la base de test dédiée.

`202611140006_finance_ledger.js` ajoute les comptes, budgets, journaux,
lignes comptables et paiements. RLS forcée et FK composites sont appliquées
aux cinq tables; triggers PostgreSQL imposent comptes/budgets/journaux
immuables, équilibre avant publication, impossibilité de committer un brouillon,
plafond budgétaire sérialisé et contre-écriture exacte des paiements annulés.
Les permissions Finance et les rôles `FINANCE_MANAGER` / `FINANCE_VIEWER` sont
ajoutés au catalogue RBAC. Tests d'intégration PostgreSQL/HTTP et cycle
`down/up` validés sur la base de test dédiée. Les anciennes migrations
historiques restent exclues.

`202611140007_procurement_matching.js` ajoute les commandes générées par
l'attribution d'une offre, les réceptions partielles et les factures
fournisseur. Elle ajoute les permissions de lecture/écriture dédiées,
applique la RLS forcée et des FK tenant-composites, puis impose les lignes et
totaux copiés de l'offre, le plafond de réception, le calcul des montants de
facture et l'approbation Workflow obligatoire avant acceptation d'un écart.
Migration et contraintes validées par cycle `down/up` et intégration sur
PostgreSQL de test; aucune migration historique n'est exécutée.

`202611140008_offline_sync.js` ajoute les appareils, lots, opérations d'inbox
et événements d'outbox tenant-scoped avec RLS forcée, clés idempotentes,
séquences d'appareil et permissions dédiées. L'application n'accepte qu'une
liste explicite de commandes append-only et vérifie aussi la permission du
domaine cible. Le cycle `down/up` et les tests PostgreSQL/HTTP sont exécutés
sur la base de test dédiée; les migrations Offline historiques ne sont pas
lancées.

`202611140009_restrict_runtime_catalog_privileges.js` limite les tables
globales sensibles au runtime en lecture seule, retire son accès à l'état des
migrations et interdit la modification/suppression de l'audit. Le migrator
reste propriétaire des opérations de schéma et de ces catalogues. Le cycle
`down/up` a été vérifié sur PostgreSQL jetable; les tests d'intégration passent
sur cette base et la base dédiée déjà provisionnée.

`202611140010_audit_append_only.js` ajoute des triggers PostgreSQL qui refusent
`UPDATE`, `DELETE` et `TRUNCATE` sur `audit_logs`, y compris par le rôle
migrator. Le cycle `down/up` a été vérifié sur PostgreSQL jetable et les tests
vérifient ces refus sur la base jetable et la base de test dédiée.

`202611150001_shared_http_rate_limits.js` crée les compteurs partagés du
throttling Nest, avec une clé d'empreinte non réversible, des fenêtres et
blocages expirables; il accorde au runtime les seuls droits nécessaires sur
cette table sans tenant. Les tests PostgreSQL couvrent le partage entre
instances, l'incrément atomique concurrent, l'expiration et le nettoyage.

`202611150002_auth_mfa.js` ajoute des facteurs TOTP chiffrés et des codes de
secours hachés à usage unique, tous deux tenant-scoped avec RLS forcée. Le
runtime accède à ces tables via ses privilèges par défaut; les tests couvrent
l'enrôlement, la validation, le rejeu, la désactivation et la révocation de
session sur PostgreSQL.

`202611160001_auth_mfa_policy.js` ajoute une politique MFA tenant-scoped par
rôle, avec RLS forcée et la permission `auth:mfa:manage` pour `ORG_ADMIN`.
Les tests PostgreSQL couvrent le blocage des routes jusqu'à l'enrôlement
obligatoire et la réapplication de la migration après `down`.

`202611160002_auth_password_recovery.js` ajoute les jetons de récupération
tenant-scoped à usage unique et RLS forcée ainsi que `users:recover` pour
`ORG_ADMIN`. Le test Auth PostgreSQL couvre l'émission, l'expiration logique,
la consommation, le rejeu, la révocation de session et l'audit; la migration
a passé `down/up` sur une base jetable.

`202611160003_auth_mfa_recovery.js` ajoute la permission
`users:mfa:recover` à `ORG_ADMIN`. Le reset réutilise les tables MFA déjà
protégées par RLS forcée; le test PostgreSQL vérifie l'éligibilité MFA de
l'administrateur et de la cible, la protection des comptes hors politique,
l'interdiction d'auto-reset, la révocation des sessions, le ré-enrôlement et
l'audit. La migration a passé `down/up` sur une base jetable.

`202611160004_api_keys.js` ajoute le stockage tenant-scoped `api_keys`, RLS
forcée et `api-keys:manage` pour `ORG_ADMIN`. Le token bearer est révélé une
seule fois et seul son hash est persistant; les permissions sont bornées et les
clés sont révoquées après récupération de mot de passe ou du facteur MFA. La
migration a passé `down/up` et la vérification RLS forcée sur PostgreSQL
jetable; les tests HTTP couvrent step-up MFA, scopes, tenant, expiration,
révocation, audit et invalidation.

`202611170001_mfa_recovery_approval.js` ajoute la demande et l'approbation à
deux personnes des resets MFA avec RLS forcée, FK composites, échéance de
30 minutes et états contrôlés. L'intégration PostgreSQL vérifie l'absence
d'auto-approbation, le step-up de chaque administrateur, la correspondance du
dossier, l'expiration, le reset/invalidation atomique et l'audit.

`202611170002_cross_warehouse_transfers.js` ajoute l'entrepôt destination aux
transferts existants (rétro-rempli avec l'entrepôt source), puis remplace les
FK qui imposaient un seul entrepôt par des FK composites vers les entrepôts et
emplacements source/destination et protège l'entrepôt destination contre une
modification hors création. La migration préserve les enregistrements et la
RLS existants; son rétro-remplissage et son cycle `down/up` ont été validés
sur une base PostgreSQL jetable avec un transfert antérieur à la migration.

`202611170003_workflow_assignments.js` ajoute les événements d'affectation et
de délégation tenant-scoped, les permissions `workflow:assign` et
`workflow:delegate`, les FK de remplacement limitées au même état/version,
les index anti-branchement, la RLS forcée et l'immutabilité append-only.

`202611170004_workflow_assignment_deadlines.js` ajoute une échéance explicite
optionnelle aux affectations, préservée lors d'une délégation, et l'index
partiel pour la liste tenant-scoped des affectations échues. Les données
antérieures restent sans échéance; aucun SLA par défaut n'est introduit.

`202611190001_procurement_stock_receipts.js` lie les lignes de réception aux
mouvements Stock `IN` par une FK tenant-composite et une unicité de mouvement.
Un trigger vérifie le produit, le sens et l'égalité de quantité; les lignes de
commande sans produit ne portent pas de mouvement. La migration ne backfill
pas les anciennes réceptions, faute de destination/lot démontrable. Son
`down` est réservé aux bases jetables; le cycle ciblé `down/up` a été exécuté
sur PostgreSQL 16 jetable le 19 novembre 2026.



## 202612170001_auth_user_management.js
Forward-only migration adds users.version (integer, default 1), registers users:update, and grants it to ORG_ADMIN. The PATCH route uses optimistic concurrency; persistent environments apply the migration through the explicit Knex migration job. Local qualification: 27 persistent MVP migrations complete and 51/51 disposable PostgreSQL integration tests pass. Production approval and backup/restore rehearsal remain open.
