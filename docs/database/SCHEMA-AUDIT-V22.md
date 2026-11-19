# Audit du schéma PostgreSQL — V22

## Résultat

Audit en lecture du schéma cible, appliqué depuis les migrations Knex actives
sur une base PostgreSQL 16.15 jetable le 18 novembre 2026.

| Vérification | Résultat |
|---|---|
| Migrations Knex actives appliquées | 23 |
| Tables applicatives (hors `knex_migrations` et `knex_migrations_lock`) | 48 |
| Propriétaire des tables applicatives | `sigasp_migrator` pour les 48 tables |
| Tables du dictionnaire absentes de la base | 0 |
| Tables réelles absentes du dictionnaire | 0 |
| Tables tenant-scoped repérées par `tenant_id` | 43 |
| Tables tenant-scoped sans RLS forcée et policy `app.tenant_id` | 0 |
| Tables réelles sans bloc d'entité dans l'ERD initial | 8 |
| Colonnes cataloguées | 459 |
| Contraintes cataloguées | 349 |
| Index catalogués | 176 |

Les contrôles ont vérifié `relrowsecurity`, `relforcerowsecurity` et la
présence du contexte `app.tenant_id` dans les clauses `USING` et `WITH CHECK`
des policies de chaque table possédant `tenant_id`.

## Inventaire constaté

| Périmètre | Tables PostgreSQL réelles |
|---|---|
| Identité, RBAC, audit et protection HTTP | `tenants`, `users`, `audit_logs`, `permissions`, `roles`, `role_permissions`, `user_roles`, `auth_sessions`, `refresh_tokens`, `auth_mfa`, `auth_mfa_recovery_codes`, `auth_mfa_policies`, `auth_password_recovery_tokens`, `auth_mfa_recovery_requests`, `api_keys`, `http_rate_limit_counters` |
| Stock, emplacements, lots et transferts | `products`, `product_lots`, `stock_entries`, `warehouses`, `warehouse_locations`, `stock_transfers`, `stock_transfer_lines` |
| Workflow | `workflow_definitions`, `workflow_transitions`, `workflow_instances`, `workflow_actions`, `workflow_assignments` |
| Procurement | `procurement_suppliers`, `purchase_requests`, `purchase_request_lines`, `procurement_quotes`, `procurement_quote_lines`, `purchase_orders`, `purchase_order_lines`, `purchase_receipts`, `purchase_receipt_lines`, `supplier_invoices`, `supplier_invoice_lines` |
| Finance | `finance_accounts`, `finance_budgets`, `finance_journal_entries`, `finance_journal_lines`, `finance_payments` |
| Offline | `offline_devices`, `offline_sync_batches`, `offline_sync_operations`, `offline_sync_outbox` |

Les cinq tables sans colonne `tenant_id` sont `tenants`, les trois catalogues
globaux RBAC (`permissions`, `roles`, `role_permissions`) et
`http_rate_limit_counters`. Les catalogues et `tenants` sont limités par ACL
runtime; les compteurs HTTP ont des droits dédiés. `knex_migrations` et
`knex_migrations_lock` sont des tables techniques, hors dictionnaire métier,
et ne sont pas incluses dans les 48 tables applicatives.

## Écarts et correction documentaire

Le dictionnaire de données énumérait les 48 tables effectivement créées. En
revanche, l'ERD ne décrivait pas comme entités autonomes huit tables déjà
présentes : `audit_logs`, `http_rate_limit_counters`, `permissions`,
`role_permissions`, `roles`, `user_roles`, `workflow_actions` et
`workflow_transitions`. Les entités et relations manquantes ont été ajoutées à
[DOMAIN-ERD.mmd](../uml/DOMAIN-ERD.mmd).

Le détail physique des colonnes, types PostgreSQL, nullabilités, valeurs par
défaut, contraintes et index est consigné dans le
[catalogue PostgreSQL V22](./POSTGRES-SCHEMA-CATALOG-V22.md).

## Vérification reproductible

- Migrations : `knex.migrate.latest()` avec le `knexfile.js` actif; 23
  migrations appliquées au PostgreSQL 16.15 jetable.
- Catalogue PostgreSQL comparé au dictionnaire et aux entités ERD : 48
  tables, 48 entrées de dictionnaire, 48 entités ERD, aucun nom manquant ou
  supplémentaire; 0 table tenant-scoped en défaut RLS.
- Catalogue généré : 459 colonnes, 349 contraintes et 176 index; contrôle
  ASCII effectué pour éviter les altérations d'encodage.
- `npm run test:integration` : 10 fichiers, 47 tests passés, 0 échec, 0
  ignoré.
- `npm run check:no-ts` : passé, aucun fichier TypeScript/TSX.
- `npm run build` : passé, 95 fichiers JavaScript contrôlés, 0 erreur.

## Portée et limites

Ce résultat prouve le schéma effectivement créé par les migrations cibles sur
une base vide, la correspondance de l'ensemble des noms de tables avec le
dictionnaire, la propriété par le migrator et la couverture RLS constatée.
L'approbation demandée retient ce schéma comme baseline canonique V22 pour les
seuls objets effectivement livrés; elle n'approuve pas les règles des domaines
non livrés, ne prouve pas la parité avec les 49 modules historiques et ne
constitue pas un dump de production. Voir
[ADR-0013](../architecture/ADR-0013-v22-canonical-schema-approval.md).

Aucune migration historique, migration `down`, donnée persistante ou
environnement de production n'a été utilisé.
