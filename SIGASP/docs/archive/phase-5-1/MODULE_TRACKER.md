<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Suivi des 18 Modules - Status Tracker

## Legend
- ✅ Complet
- 🔄 En progression
- ⬜ À démarrer
- ⚠️ Bloqué / En révision

---

## PHASE 5.1 - ENTREPÔTS & TRANSFERTS ✅

| # | Module | Backend | DB | Frontend | Tests | Status |
|----|--------|---------|----|---------|----|--------|
| 5 | Entrepôts | ✅ (routes/service/repo) | ✅ warehouses + locations | ⬜ WarehousesPage | ⬜ | ✅ |
| 11 | Demande Stock Interne | ✅ (transfers, execute logic) | ✅ internal_transfers + items | ⬜ InternalTransfersPage | ⬜ | ✅ |
| 12 | Transfert entre Dépôts | ✅ (ship/receive workflow) | ✅ warehouse_transfers + items | ⬜ WarehouseTransfersPage | ⬜ | ✅ |
| 13 | Élimination Stock | ✅ (approval, execute) | ✅ stock_disposal + items | ⬜ StockDisposalPage | ⬜ | ✅ |

---

## PHASE 5.2 - CHAÎNE D'ACHATS ⬜

| # | Module | Backend | DB | Frontend | Tests | Status |
|----|--------|---------|----|---------|----|--------|
| 6 | Demandes d'Achat | ⬜ | ⬜ | ⬜ | ⬜ | À démarrer |
| 7 | Analyse des Offres | ⬜ | ⬜ | ⬜ | ⬜ | À démarrer |
| 8 | Bons de Commande | ⬜ (extension) | ⬜ (extension) | ⬜ (enrichir) | ⬜ | À démarrer |
| 9 | Réception | ⬜ (nouveau module) | ⬜ receivings + items | ⬜ ReceivingsPage | ⬜ | À démarrer |

---

## PHASE 5.3 - FINANCES ⬜

| # | Module | Backend | DB | Frontend | Tests | Status |
|----|--------|---------|----|---------|----|--------|
| 14 | Demande Paiement | ⬜ (extension payments) | ⬜ (payment_requests + terms) | ⬜ PaymentRequestsPage | ⬜ | À démarrer |
| 15 | Budget | ⬜ | ⬜ (budgets, budget_lines, tracking) | ⬜ BudgetsPage | ⬜ | À démarrer |

---

## PHASE 5.4 - INTELLIGENCE 🔄

| # | Module | Backend | DB | Frontend | Tests | Status |
|----|--------|---------|----|---------|----|--------|
| 17 | Alertes Intelligentes | 🔄 | ✅ alert_rules + alert_logs | 🔄 AlertsPage | ⬜ | En progression |
| 18 | Gestion Documentaire | 🔄 | ✅ documents + document_tags | 🔄 DocumentsPage | ⬜ | En progression |

---

## PHASE 5.5 - PARAMÉTRAGE ⬜

| # | Module | Backend | DB | Frontend | Tests | Status |
|----|--------|---------|----|---------|----|--------|
| 3 | Paramétrage | ⬜ | ⬜ (settings table) | ⬜ SettingsPage | ⬜ | À démarrer |

---

## MODULES DE BASE (EXISTANTS) - EXTENSIONS ✅→🔄

| # | Module | État Actuel | Extension Nécessaire | Status |
|----|--------|-------------|---------------------|--------|
| 1 | Authentification | ✅ | Naucune | ✅ |
| 2 | Gestion Utilisateurs | ✅ (partiel) | Compléter endpoints RBAC | 🔄 |
| 4 | Produits | ✅ | Ajouter warehouse_id optionnel | 🔄 |
| 10 | Gestion Stock | ✅ | Intégrer stock_by_location | 🔄 |
| 16 | Gestion Fournisseurs | ✅ | Ajouter historique + rating | 🔄 |

---

## Détails Prochaine Étape - PHASE 5.2 (Semaine 3-5)

### Module 6 : Purchase Requests

**Tasks :**
- [ ] Créer src/modules/purchase-requests/repository.js
- [ ] Créer src/modules/purchase-requests/service.js
- [ ] Créer src/modules/purchase-requests/routes.js
- [ ] Migration: tables purchase_requests + purchase_request_items
- [ ] Frontend: PurchaseRequestsPage avec form + list
- [ ] Tests intégration: create, approve, cancel workflows
- [ ] Intégration RBAC: permissions purchase_requests.*

**Dépendances :** Produits ✅, Fournisseurs ✅

**Impact stock :** Aucun (pré-commande)

---

### Module 7 : Quote Analysis

**Tasks :**
- [ ] Créer src/modules/quote-analysis/
- [ ] Logique: calcul score offre (prix, délai, rating fournisseur)
- [ ] Migration: tables quotes + quote_items
- [ ] Frontend: QuoteAnalysisPage avec tableau comparatif
- [ ] Action : "Award" → crée automatiquement Purchase dans módulo 8
- [ ] RBAC: permissions quotes.*

**Dépendances :** Purchase Requests (6), Fournisseurs ✅

**Impact :** Intègre l'offre sélectionnée à l'étape suivante

---

### Module 8 : Bons de Commande (Extension)

**Tasks :**
- [ ] ALTER TABLE purchases: ajouter quote_id FK, warehouse_id_receipt FK
- [ ] Créer route POST /purchases avec création depuis offre
- [ ] Enrichir PurchasesPage : afficher quote source
- [ ] Tests : createFromQuote validation

**Dépendances :** Quote Analysis (7)

---

### Module 9 : Receivings (Nouveau)

**Tasks :**
- [ ] Créer src/modules/receivings/
- [ ] Logique: vérifier qty vs qty_ordered, condition (OK/défaut/partiel)
- [ ] Migration: tables receivings + receiving_items
- [ ] Frontend: ReceivingsPage avec workflow
- [ ] Intégration: reçu complet → met à jour stock_by_location
- [ ] RBAC: permissions receivings.*

**Dépendances :** Purchases (8), Entrepôts (5)

**Impact stock :** Chaque réception met à jour warehouse_id_receipt spec dans purchases

---

## Contacts & Responsabilités

- **Architecture:** SIGASP project lead
- **Backend:** Node.js/Fastify developer
- **Frontend:** React/Vite developer
- **DB/Migrations:** Knex specialist
- **QA/Tests:** Test automation engineer
- **Docs:** Technical writer

---

## Dates Jalons

- **D+7j :** Phase 5.1 ✅ complétée + frontend pages
- **D+21j :** Phase 5.2 déployée
- **D+35j :** Phase 5.3 déployée
- **D+49j :** Phase 5.4 déployée
- **D+56j :** Phase 5.5 déployée + stabilisation
- **D+70j :** V2 complète en production

---

## Notes Importantes

1. **Migration Knex :** Chaque phase crée une migration unique à jour_nouveau
   ```
   202604040001_add_warehouses_and_transfers.js
   202604070002_add_purchase_chain.js
   202604130003_add_budgets_and_alerts.js
   ```

2. **Sync Offline :** Tous les modules sont automatiquement tracked dans sync_queue

3. **RBAC :** Voir RBAC_MATRIX.md pour la grille permissions complète

4. **Frontend :** Utiliser les composants existants (DataTable, FormCard, DetailPanel)

5. **Testing :** Priorité aux workflows critiques (approval, stock movements)

