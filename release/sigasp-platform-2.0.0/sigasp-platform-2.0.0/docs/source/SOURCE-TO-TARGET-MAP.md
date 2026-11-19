# Correspondance source Fastify → cible NestJS

Cette correspondance est une première cartographie de travail issue des noms de dossiers et fichiers observés. Elle ne vaut pas validation fonctionnelle : chaque route/service/repository doit être comparé avant portage.

| Domaine cible | Modules source à examiner en priorité |
|---|---|
| Stock | `stock`, `inventory`, `warehouses`, `receivings`, `stock-disposal`, `products`, `pharmacy` |
| Transferts | `warehouse-transfers`, `internal-transfers`, `warehouses`, `stock` |
| Workflow | `workflow`, `purchase-requests`, `approvals` si présent, `documents`, `notifications` |
| Procurement | `procurement`, `purchase-requests`, `purchases`, `suppliers`, `quote-analysis`, `budgets` |
| Lots | `products`, `receivings`, `inventory`, `stock`, extensions MSI/lot à confirmer dans migrations |
| Finance | `finance`, `accounting`, `cash`, `payments`, `invoicing`, `sales`, `budgets`, `subscriptions` |
| Triangulation | `procurement`, `purchases`, `receivings`, `invoicing`, `payments`, `finance` |
| Offline | `sync`, `offline` si présent, `device_registry`, `sync_queue`, `sync_batches`, `sync_conflicts`, `sync_history` |

## Modules transverses
`auth`, `users`, `organizations`, `security`, `api-keys`, `audit`, `audit-logs`, `documents`, `integrations`, `alerts`, `notifications`, `reports`, `search`, `data-export`, `webhooks`, `projects`, `programs`, `program-activities`, `donors`, `grants`, `compliance`, `rules`, `analytics`, `dashboard`.

## Protocole de portage
Pour chaque module source, relever les endpoints, schémas d'entrée/sortie, permissions, tables touchées, transactions, événements, tests et erreurs. Les modules sources qui couvrent plusieurs domaines doivent être découpés par cas d'usage et non copiés fichier pour fichier.

## Incréments portés

| Sources de référence | Cible V2 | Statut |
|---|---|---|
| Module source `api-keys` (contrat historique non validé) | Gestion Auth des clés API, migration `202611160004_api_keys.js`, permission `api-keys:manage` | Nouveau contrat V2 sécurisé livré; secret hashé révélé une fois, scopes bornés, step-up MFA, RLS et révocation testés; aucune parité historique revendiquée |
| Sources Stock, entrepôts, transferts et lots | Modules Stock, Transferts et Lots, schémas Zod, migrations `202611130001_stock_foundation.js`, `202611140001_stock_locations.js`, `202611140002_stock_transfers.js` et `202611140005_lot_traceability.js` | Catalogue, mouvements, entrepôts/emplacements, lots/expiration/rappels et transferts internes multi-lots avec RBAC, audit et tests PostgreSQL livrés; réceptions et inter-entrepôts restent non portés |
| Sources Workflow et approbations | Modules Workflow, migrations `202611140003_workflow_core.js`, `202611170003_workflow_assignments.js` et `202611170004_workflow_assignment_deadlines.js` | Définitions/instances tenant-scoped, approbation optionnelle, affectations/délégations, échéances explicites et détection des retards; SLA automatiques, escalade et notifications restent non portés |
| `procurement/routes.js`, migrations historiques de demandes et d'analyse d'offres | Module Procurement, migrations `202611140004_procurement_core.js` et `202611140007_procurement_matching.js` | Fournisseurs, demandes, offres, attribution, commandes, réceptions et rapprochement de factures avec Workflow d'exception livrés; budgets, portail et intégration paiement restent non portés |
| Sources Finance sélectionnées et inventaire des domaines budgets/paiements | Module Finance, migration `202611140006_finance_ledger.js` | Plan comptable, budgets par compte de charge, journaux équilibrés et paiements avec contre-écriture livrés; FX, clôture, rapprochement bancaire et intégration Procurement restent non portés |
| Sources Sync archivées et tables historiques d'appareils/queue/conflits | Module Offline, migration `202611140008_offline_sync.js` | Appareils révocables, inbox/outbox idempotentes, séquences et commandes allowlistées Stock/Procurement/Finance livrés; réplication générique, versions/tombstones métier et arbitrage restent non portés |
