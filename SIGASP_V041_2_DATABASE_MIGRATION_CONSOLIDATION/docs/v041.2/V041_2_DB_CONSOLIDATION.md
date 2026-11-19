# V041.2 — DATABASE & MIGRATION CONSOLIDATION

## Objectif
Faire converger le modèle PostgreSQL, les migrations Knex, les repositories/services, les seeds et les tests vers **une seule source de vérité**.

## Source de vérité retenue
`10_SQL/*.sql` avec les schémas :
- ref
- org
- sec
- procurement
- inventory
- finance
- audit

## Écart mesuré
Tables (nom feuille) présentes uniquement dans le modèle SQL canonique :
- account
- accounting_entry
- accounting_line
- accounting_rule
- analytic_axis
- app_user
- currency
- entity
- event
- inventory_policy
- item
- journal
- purchase_order
- purchase_request
- role
- site
- stock_movement
- uom
- user_role

Tables présentes uniquement dans les migrations Knex actives :
- accounting_rules
- audit_events
- goods_receipt_lines
- goods_receipts
- inventory_layers
- inventory_movements
- journal_entries
- journal_lines
- purchase_order_lines
- purchase_orders
- purchase_requests
- users

## Décision
Les migrations existantes restent traçables mais ne sont pas considérées comme preuve de conformité tant qu'elles ne reproduisent pas le modèle canonique.

## Stratégie de migration
1. baseline PostgreSQL propre ;
2. création des schémas ;
3. tables `ref/org/sec/procurement/inventory/finance/audit` ;
4. PK/FK/UNIQUE/CHECK ;
5. index ;
6. triggers/procédures nécessaires ;
7. seeds de référence séparés des fixtures ;
8. validation Knex ;
9. tests transactionnels ;
10. validation E2E.

## Règle d'acceptation
Une migration ne peut être marquée PASS qu'après comparaison structurelle avec le SQL canonique et exécution sur une base PostgreSQL neuve.
