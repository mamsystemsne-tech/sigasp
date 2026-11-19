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
| Sources Stock, entrepôts, transferts, lots et élimination | Modules Stock, Transferts et Lots, schémas Zod, migrations `202611130001_stock_foundation.js`, `202611140001_stock_locations.js`, `202611140002_stock_transfers.js`, `202611140005_lot_traceability.js` et `202611170002_cross_warehouse_transfers.js` | Catalogue minimal, mouvements `IN/OUT`, entrepôts/emplacements, lots/expiration/rappels, transferts internes multi-lots et transferts inter-entrepôts immédiats livrés avec RBAC, audit et tests; catalogue MSI complet, unités/conversions, seuils, inventaire physique/ajustements, expédition/réception différée, éliminations et chaîne du froid restent non portés (voir [analyse transferts V23](../roadmap/V23-TRANSFER-SOURCE-ANALYSIS.md), [analyse Stock V23](../roadmap/V23-STOCK-SOURCE-ANALYSIS.md) et [audit V25–V27](../roadmap/V25-V27-DOMAIN-GAP-ANALYSIS.md)) |
| Sources Workflow et approbations | Modules Workflow, migrations `202611140003_workflow_core.js`, `202611170003_workflow_assignments.js` et `202611170004_workflow_assignment_deadlines.js` | Définitions/instances tenant-scoped, approbation optionnelle, affectations/délégations, échéances explicites et détection des retards; SLA automatiques, escalade et notifications restent non portés (voir [analyse Workflow/Procurement V24](../roadmap/V24-WORKFLOW-PROCUREMENT-SOURCE-ANALYSIS.md)) |
| `purchases/service.js`, `procurement/routes.js`, migrations historiques de demandes et d'analyse d'offres | Module Procurement, migrations `202611140004_procurement_core.js` et `202611140007_procurement_matching.js` | Fournisseurs, demandes, offres, attribution, commandes, réceptions partielles/idempotentes et rapprochement de factures avec Workflow d'exception livrés; le service historique ajoute aussi un mouvement Stock `IN` lors d'une réception, contrairement à la réception V2 qui n'altère pas Stock/Lots; intégration Stock/Lots, budgets, portail et intégration paiement restent non portés (voir [analyses V23](../roadmap/V23-STOCK-SOURCE-ANALYSIS.md) et [V24](../roadmap/V24-WORKFLOW-PROCUREMENT-SOURCE-ANALYSIS.md)) |
| Sources Finance sélectionnées et inventaire des domaines budgets/paiements | Module Finance, migration `202611140006_finance_ledger.js` | Plan comptable, budgets par compte de charge, journaux équilibrés et paiements avec contre-écriture livrés; FX, clôture, rapprochement bancaire et intégration Procurement restent non portés (voir [audit V25–V27](../roadmap/V25-V27-DOMAIN-GAP-ANALYSIS.md)) |
| `invoicing/routes.js`, commandes, réceptions et factures fournisseur | Matching de facture limité dans Procurement; `TriangulationModule` réservé | Correspondance stricte devise/prix/quantité reçue avec Workflow d'exception; pas de module trois voies dédié, de tolérances approuvées ou d'intégration paiement Finance (voir [audit V25–V27](../roadmap/V25-V27-DOMAIN-GAP-ANALYSIS.md)) |
| Sources Sync archivées et tables historiques d'appareils/queue/conflits | Module Offline, migration `202611140008_offline_sync.js` | Appareils révocables, inbox/outbox idempotentes, séquences et commandes allowlistées Stock/Procurement/Finance livrés; réplication générique, versions/tombstones métier et arbitrage restent non portés (voir [audit V25–V27](../roadmap/V25-V27-DOMAIN-GAP-ANALYSIS.md)) |
