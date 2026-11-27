# Dictionnaire de données cible — Auth/RBAC, Stock, Transferts, Workflow, Procurement, Lots, Finance et Offline

Portée : objets réellement créés par les migrations cibles foundation,
Stock, Auth/RBAC, Transferts, Workflow, Procurement, Lots, Finance et Offline. Ce dictionnaire n'est
pas le dictionnaire métier complet des anciens modules.
Voir aussi l'[ERD des domaines portés](../uml/DOMAIN-ERD.mmd).
Le catalogue physique exhaustif généré depuis PostgreSQL (colonnes, types,
nullabilité, défauts, contraintes et index) est dans
[POSTGRES-SCHEMA-CATALOG-V22.md](POSTGRES-SCHEMA-CATALOG-V22.md); il décrit le
DDL constaté et ne vaut pas validation métier.

## Identité et audit

| Table | Grain et colonnes principales | Isolation |
|---|---|---|
| `tenants` | Organisation; `id`, `code`, `name`, `is_active` | Catalogue global; runtime en lecture seule |
| `users` | Compte dans un tenant; `id`, `tenant_id`, `email`, `password_hash`, `display_name`, `is_active` | RLS forcée par `tenant_id` |
| `audit_logs` | Événement d'audit; `id`, `tenant_id`, acteur, action, cible, métadonnées JSONB, date | RLS forcée par `tenant_id`; runtime en insertion seule; écriture dans la transaction métier |

## RBAC et sessions

| Table | Grain et colonnes principales | Isolation |
|---|---|---|
| `permissions` | Catalogue global; `code`, `description` | Global; runtime en lecture seule |
| `roles` | Catalogue global; `code`, `name`, `description` | Global; runtime en lecture seule |
| `role_permissions` | Association rôle/permission; clé `role_code`, `permission_code` | Global; runtime en lecture seule |
| `user_roles` | Rôle attribué à un utilisateur; `tenant_id`, `user_id`, `role_code`, `assigned_by`, `created_at` | RLS forcée; FK composite vers l'utilisateur du même tenant |
| `auth_sessions` | Session d'un utilisateur; `id`, `tenant_id`, `user_id`, `expires_at`, `revoked_at`, `created_at` | RLS forcée; FK composite vers l'utilisateur du même tenant |
| `refresh_tokens` | Un secret de refresh (empreinte uniquement); `id`, `tenant_id`, `session_id`, `token_hash`, `expires_at`, `revoked_at`, `replaced_by_id` | RLS forcée; FK composite vers la session du même tenant |
| `auth_mfa` | Facteur TOTP de l'utilisateur; `tenant_id`, `user_id`, secret chiffré AES-256-GCM, échéance d'enrôlement, date d'activation, dernier pas consommé | RLS forcée; un facteur par utilisateur/tenant; déchiffrement via `MFA_ENCRYPTION_KEY`; verrouillage concurrent du facteur |
| `auth_mfa_recovery_codes` | Code de secours; `tenant_id`, `user_id`, `code_hash`, `used_at`, `created_at` | RLS forcée; hash uniquement; consommation atomique à usage unique; suppression à la désactivation du MFA |
| `auth_mfa_policies` | Politique MFA du tenant; `tenant_id`, rôles obligatoires, `updated_at` | RLS forcée; une politique par tenant; rôles limités au catalogue applicatif; mutation auditée |
| `auth_password_recovery_tokens` | Jeton de récupération à usage unique; `tenant_id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at` | RLS forcée; hash uniquement; un jeton actif par compte; consommation transactionnelle et révocation des sessions |
| `auth_mfa_recovery_requests` | Demande de reset facteur MFA; `tenant_id`, `id`, `target_user_id`, `requested_by_user_id`, `approved_by_user_id`, `case_reference`, `status`, `expires_at`, `approved_at`, `created_at` | RLS forcée; cible, demandeur et approbateur du même tenant; approbateur distinct; expiration 30 minutes; reset MFA atomique à l'approbation |
| `api_keys` | Clé d'accès machine; `tenant_id`, `id`, `user_id`, `name`, `key_hash`, `permissions`, `expires_at`, `last_used_at`, `revoked_at`, `created_at` | RLS forcée; hash SHA-256 du bearer complet uniquement; permissions bornées au propriétaire; expiration et révocation |

Les tables tenant-scoped requièrent un contexte PostgreSQL transaction-local
`app.tenant_id` sur la même connexion avant lecture ou écriture. Les rôles
`permissions`, `roles` et `role_permissions` sont des catalogues non tenant.
La migration `202611140009_restrict_runtime_catalog_privileges.js` interdit
au runtime de modifier ces catalogues, le registre des tenants, l'historique
d'audit ou l'état des migrations; seul le migrator gère ces objets.
Les tables Auth sont créées par `202611130002_auth_rbac.js`; elles dépendent
de la clé unique `(tenant_id, id)` sur `users` ajoutée par
`202611130001_stock_foundation.js`.

La colonne `audit_logs.metadata` ne doit contenir ni mot de passe, ni token,
ni autre secret. L'application écrit les événements Auth dans la transaction;
les ACL et les triggers de `202611140010_audit_append_only.js` interdisent au
runtime et au migrator de modifier/supprimer ou tronquer l'audit.

## Protection HTTP

| Table | Grain et colonnes principales | Isolation |
|---|---|---|
| `http_rate_limit_counters` | Compteur par throttler et empreinte de clé; `throttler_name`, `tracker_hash`, `total_hits`, échéance de fenêtre, blocage et mise à jour | Global, sans données personnelles en clair ni `tenant_id`; runtime limité aux opérations de compteur; lignes expirées purgées par lots |

`tracker_hash` est un SHA-256 de la clé fournie par Nest Throttler; les adresses
IP et les identités de compte ne sont pas stockées. Les compteurs sont partagés
entre les réplicas via PostgreSQL. Voir
[ADR-0005](../architecture/ADR-0005-shared-http-rate-limits.md).

La migration `202611150002_auth_mfa.js` ajoute les facteurs et codes de secours.
`202611160001_auth_mfa_policy.js` ajoute la politique tenant et la permission
`auth:mfa:manage`, attribuée à `ORG_ADMIN`; l'absence de ligne équivaut à une
liste de rôles obligatoires vide.
`202611160002_auth_password_recovery.js` ajoute les jetons de récupération et
la permission `users:recover`, attribuée à `ORG_ADMIN`; l'émission et
l'utilisation du jeton sont auditées.
`202611160003_auth_mfa_recovery.js` ajoute `users:mfa:recover` à `ORG_ADMIN`;
le reset opérateur réutilise les tables MFA existantes, sans stockage de code
en clair ni nouvelle table.
`202611170001_mfa_recovery_approval.js` crée les demandes tenant-scoped avec
RLS forcée, FK composites demandeur/cible/approbateur et état d'approbation
distinct; le reset n'intervient qu'après l'approbation MFA à usage unique d'un
second administrateur.
`202611160004_api_keys.js` ajoute `api_keys` avec RLS forcée et la permission
`api-keys:manage` pour `ORG_ADMIN`. Les secrets ne sont révélés qu'à la
création; le MFA step-up, l'audit et la révocation après récupération Auth
sont appliqués dans la même transaction métier.
La clé de chiffrement n'est pas stockée dans PostgreSQL; sa perte exige une
réinitialisation opérationnelle de l'enrôlement MFA concerné.
`202611170003_workflow_assignments.js` ajoute les événements d'affectation et
de délégation tenant-scoped, les permissions `workflow:assign` et
`workflow:delegate`, les FK de remplacement limitées au même état/version,
les index anti-branchement, la RLS forcée et l'immutabilité append-only.
`202611170004_workflow_assignment_deadlines.js` ajoute une échéance absolue
optionnelle aux événements d'affectation et un index partiel pour la lecture
tenant-scoped des tâches échues; les anciennes affectations restent sans date.

## Entrepôts et stock

| Table | Grain et colonnes principales | Isolation |
|---|---|---|
| `products` | Produit tenant-scoped; `id`, `tenant_id`, `sku`, `name`, `unit`, `is_active`, `lot_tracking_enabled`, `expiry_tracking_enabled`, `metadata`, audit/version | RLS forcée; SKU unique dans le tenant; expiration implique le suivi par lot |
| `product_lots` | Lot immuable sauf rappel; `id`, `tenant_id`, `product_id`, `lot_number`, dates, statut, motif/auteur/date de rappel, clé d'idempotence | RLS forcée; FK composites; numéro unique par produit; lot rappelé non réactivable |
| `warehouses` | Entrepôt; `id`, `tenant_id`, `code`, `name`, `is_active` | RLS forcée; code unique dans le tenant |
| `warehouse_locations` | Emplacement; `id`, `tenant_id`, `warehouse_id`, `code`, `name`, `is_active`, `is_virtual` | RLS forcée; FK composite tenant/entrepôt et code unique dans l'entrepôt |
| `stock_entries` | Fait append-only; `id`, `tenant_id`, `product_id`, `location_id`, `lot_id`, `operation`, `quantity`, `idempotency_key`, `metadata`, `created_at` | RLS forcée; FK composites vers produit, emplacement, lot et utilisateur; lot requis pour les produits tracés; idempotence tenant-scoped |
| `stock_transfers` | Commande de transfert; `id`, `tenant_id`, `warehouse_id` (source), `destination_warehouse_id`, `source_location_id`, `destination_location_id`, `status`, `idempotency_key`, `reason`, acteur et horodatages | RLS forcée; FK composites assurent le tenant et l'appartenance de chaque emplacement à son entrepôt; état terminal irréversible |
| `stock_transfer_lines` | Ligne immuable; `id`, `tenant_id`, `transfer_id`, `product_id`, `lot_id`, `quantity`, `created_at` | RLS forcée; FK composites vers transfert, produit et lot; unicité par couple produit/lot |
| `workflow_definitions` | Graphe de workflow; `id`, `tenant_id`, `code`, `subject_type`, `initial_state`, créateur | RLS forcée; code unique dans le tenant; définition immuable |
| `workflow_transitions` | Arête autorisée; `tenant_id`, `definition_id`, `from_state`, `to_state`, `required_permission`, séparation des tâches | RLS forcée; FK composite vers définition et permission globale; unique par arête |
| `workflow_instances` | État d'une ressource; `id`, `tenant_id`, `definition_id`, `subject_type`, `subject_id`, `state`, `idempotency_key`, `version`, `metadata` | RLS forcée; une instance par ressource/définition; mises à jour versionnées; affectation courante dérivée de l'état/version |
| `workflow_actions` | Historique de transition append-only; `id`, `tenant_id`, `instance_id`, `from_state`, `to_state`, acteur, clé d'idempotence, raison, metadata | RLS forcée; FK vers instance, arête et acteur; mutation interdite |
| `workflow_assignments` | Événement d'affectation/délégation; `tenant_id`, `instance_id`, `instance_version`, `state`, responsable, acteur, type, remplacement, `deadline_at`, `deadline_specified`, clé d'idempotence, raison | RLS forcée; FK composites tenant/instance/utilisateurs et chaîne de remplacement; une seule racine et un successeur par étape; append-only; échéance conservée en délégation |
| `procurement_suppliers` | Fournisseur; `id`, `tenant_id`, `code`, `name`, coordonnées, `is_active`, créateur | RLS forcée; code unique dans le tenant |
| `purchase_requests` | Demande d'achat; `id`, `tenant_id`, `code`, demandeur, titre, devise, statut, clé d'idempotence, instance d'approbation, offre attribuée | RLS forcée; demande idempotente et transitions d'état protégées |
| `purchase_request_lines` | Ligne de demande; produit facultatif, description, quantité `NUMERIC(18,3)`, unité, estimation et spécifications JSONB | RLS forcée; lignes immuables; FK composites tenant/demande/produit |
| `procurement_quotes` | Offre fournisseur; demande, fournisseur, référence, devise, délai, statut, clé d'idempotence | RLS forcée; une offre par fournisseur/demande; conditions immuables |
| `procurement_quote_lines` | Prix proposé pour une ligne de demande; `unit_price NUMERIC(18,4)`, notes | RLS forcée; FK composites garantissant la même demande; append-only |
| `purchase_orders` | Commande attribuée; demande, offre, fournisseur, numéro, devise, total `NUMERIC(18,2)`, clé d'idempotence | RLS forcée; une commande par demande; immuable; contrôle différé contre l'offre gagnante |
| `purchase_order_lines` | Copie des lignes et prix retenus; demande, produit, quantité `NUMERIC(18,3)`, prix `NUMERIC(18,4)` | RLS forcée; immuable; cardinalité et données contrôlées contre l'offre attribuée avant commit |
| `purchase_receipts` | Réception; commande, numéro, date, clé d'idempotence, auteur | RLS forcée; numéro et clé uniques tenant; audit transactionnel |
| `purchase_receipt_lines` | Quantité reçue `NUMERIC(18,3)` par ligne de commande; `stock_entry_id` nullable vers l'entrée Stock correspondante | RLS forcée; append-only; verrou et trigger PostgreSQL interdisent la sur-réception et vérifient le lien tenant/produit/quantité; lignes produit atomiques avec le ledger; lignes sans produit sans mouvement |
| `supplier_invoices` | Facture; commande, fournisseur, date, devise, total `NUMERIC(18,2)`, statut, workflow d'exception | RLS forcée; idempotence; état terminal accepté seulement après approbation Workflow |
| `supplier_invoice_lines` | Quantité `NUMERIC(18,3)`, prix `NUMERIC(18,4)`, montant arrondi `NUMERIC(18,2)` | RLS forcée; append-only; trigger de somme, devise, rattachement et rapprochement exact |

## Offline

| Table | Grain et colonnes principales | Isolation |
|---|---|---|
| `offline_devices` | Appareil lié à un utilisateur; nom, plateforme, versions de séquence client réservée/consommée, date de révocation | RLS forcée; révocation irréversible; identifiant unique dans le tenant |
| `offline_sync_batches` | Lot idempotent; appareil, acteur, hash SHA-256, nombre d'opérations, résultat et état | RLS forcée; réutilisation d'ID avec payload différent refusée |
| `offline_sync_operations` | Commande; ID stable, séquence, type borné, payload JSONB, hash, bail et résultat terminal | RLS forcée; unicité tenant/opération et appareil/séquence; journal d'inbox |
| `offline_sync_outbox` | Résumé terminal (statut et identifiant métier) à remettre à un appareil; séquence serveur, événement JSONB et acquittement | RLS forcée; événement unique par opération/appareil; acquittement monotone |

## Finance

| Table | Grain et colonnes principales | Isolation |
|---|---|---|
| `finance_accounts` | Compte comptable; `code`, `name`, `account_type`, actif, créateur | RLS forcée; code unique tenant; immuable après création |
| `finance_budgets` | Budget d'un compte de charge; `code`, `account_id`, période, montant `NUMERIC(18,2)`, créateur | RLS forcée; périodes sans chevauchement par compte; immuable |
| `finance_journal_entries` | Écriture comptabilisée; date, devise, description, clé d'idempotence, statut, auteur, horodatages | RLS forcée; brouillon transactionnel, équilibre obligatoire avant publication et avant commit |
| `finance_journal_lines` | Ligne de journal; compte, budget facultatif, `line_number`, `debit`/`credit NUMERIC(18,2)`, description | RLS forcée; FK composites; lignes immuables; une seule colonne de montant positive |
| `finance_payments` | Paiement entrant/sortant; date, devise, montant, référence, comptes, budget facultatif, journal lié, statut et données de contre-écriture | RLS forcée; idempotence tenant-scoped; immuable sauf `posted` vers `reversed` par journal inverse exact |

Une publication de journal est équilibrée (débits = crédits > 0) et atomique.
Les budgets s'appliquent aux comptes de charge et refusent les dépassements
même sous publications concurrentes. Un paiement crée son journal dans la même
transaction; l'annulation ajoute une contre-écriture sans altérer l'historique.
Les montants sont fixés à deux décimales et chaque écriture a une seule devise;
FX, clôtures comptables et rapprochement bancaire ne sont pas inclus.

`location_id` est nullable pour préserver les mouvements antérieurs à la
migration `202611140001_stock_locations.js`. Chaque tenant reçoit l'entrepôt
virtuel `LEGACY` et l'emplacement `UNALLOCATED`; les nouveaux mouvements sans
emplacement sont attribués à ce dernier et les mouvements historiques non
localisés restent inclus dans son solde. Les soldes sont calculés depuis le
registre append-only.

La migration `202611140002_stock_transfers.js` ajoute les transferts internes.
Un transfert doit avoir au moins une ligne; la quantité est strictement
positive et les lignes ne peuvent être modifiées ou supprimées. Les permissions
de transfert sont ajoutées au catalogue RBAC par cette migration.
La migration `202611170002_cross_warehouse_transfers.js` ajoute l'entrepôt
destination et remplace la contrainte de même entrepôt par des FK composites
distinctes pour la source et la destination. Le déplacement inter-entrepôts est
immédiat et atomique; aucun stock en transit ou workflow expédition/réception
n'est modélisé. Un trigger interdit de modifier l'entrepôt destination après
création, y compris en combinant le changement avec une transition terminale.

La migration `202611140003_workflow_core.js` ajoute le moteur d'approbation
générique, les permissions et le rôle `WORKFLOW_MANAGER`. Une définition de
type `STOCK_TRANSFER` peut être liée lors de la création d'un transfert; la
transaction de transfert crée alors l'instance et l'exécution attend l'état
`approved`.

La migration `202611140004_procurement_core.js` ajoute le premier incrément
Procurement, ses permissions et le rôle `PROCUREMENT_MANAGER`. Une définition
`PURCHASE_REQUEST` peut être associée à la création d'une demande. L'attribution
est atomique avec les états des offres et nécessite l'approbation liée si elle
est configurée; les totaux comparés restent calculés en précision PostgreSQL.

La migration `202611140005_lot_traceability.js` ajoute les lots et les
références `lot_id` optionnelles pour préserver les mouvements/transferts
existants. Les nouvelles écritures des produits suivis exigent un lot actif
non expiré; les rappels sont irréversibles, audités et bloquent les mouvements.

La migration `202611140006_finance_ledger.js` ajoute comptes, budgets,
journaux, lignes comptables et paiements avec permissions `FINANCE_MANAGER` /
`FINANCE_VIEWER`. Elle force la RLS, les références composites tenant, les
écritures équilibrées et immuables, le contrôle concurrent des plafonds
budgétaires, l'idempotence, l'audit et la contre-écriture stricte des paiements.

La migration `202611140007_procurement_matching.js` ajoute les commandes,
réceptions et factures fournisseur avec RLS forcée, permissions RBAC, clés
tenant-scoped et contrôles différés d'intégrité. L'attribution copie l'offre
gagnante dans une commande; les quantités reçues sont plafonnées à la commande.
Les factures rapprochées exactement doivent conserver devise et prix de la
commande et ne pas dépasser les quantités reçues non encore facturées. Les
écarts restent en attente jusqu'à l'approbation d'un workflow de type
`SUPPLIER_INVOICE`; l'acceptation est auditée. Cette tranche ne crée pas de
paiement Finance. Le delta forward-only
`202611190001_procurement_stock_receipts.js` lie maintenant les lignes
stockables au ledger selon le périmètre borné par
[ADR-0015](../architecture/ADR-0015-procurement-stock-receipt.md); les
conversions, réceptions fractionnaires Stock et anciennes réceptions restent
hors périmètre.

La migration `202611140008_offline_sync.js` ajoute le registre des appareils,
l'inbox idempotente et ordonnée, les lots, l'outbox de résultats et les
permissions Offline. Les commandes acceptées sont limitées aux services de
mouvement Stock, demande Procurement et paiement Finance; chaque permission
de domaine est revérifiée. La réplication générique UPDATE/DELETE et les
tombstones des ressources métier restent hors périmètre.
