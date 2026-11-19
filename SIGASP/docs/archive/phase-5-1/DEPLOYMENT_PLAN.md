<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# Plan de Déploiement - 18 Modules SIGASP V2

## Synthèse Exécutive

SIGASP évolue de **8 modules** → **18 modules** en 5 phases sequencées sur ~10-12 semaines.

- **Phase 5.1 (Semaines 1-2) :** Entrepôts & Transferts → DÉPLOYÉE ✅
- **Phase 5.2 (Semaines 3-5) :** Chaîne d'Achats (Demandes → Offres → Commandes)
- **Phase 5.3 (Semaines 6-7) :** Finances Avancées (Budget + AP)
- **Phase 5.4 (Semaines 8-9) :** Intelligence & Traçabilité (Alertes + Docs)
- **Phase 5.5 (Semaine 10) :** Paramétrage & Clôture

---

## Phase 5.1 ✅ COMPLÉTÉE

### Modules Implémentés
1. **Warehouses** - Gestion multi-dépôts avec localisation
2. **Internal Transfers** - Transferts au sein d'un dépôt
3. **Warehouse Transfers** - Transferts inter-dépôts
4. **Stock Disposal** - Élimination et destruction

### Artefacts Créés

#### Backend
```
src/modules/
  ├── warehouses/
  │   ├── repository.js     (CRUD warehouses, locations, stock snapshot)
  │   ├── service.js        (Logic: create, compare stock)
  │   └── routes.js         (15 endpoints REST)
  ├── internal-transfers/
  │   ├── repository.js     (CRUD transfers, execute mouvements)
  │   ├── service.js        (Validation, approval workflow)
  │   └── routes.js         (6 endpoints REST)
  ├── warehouse-transfers/
  │   ├── repository.js     (Ship/Receive logic, status workflow)
  │   ├── service.js        (Orchestration)
  │   └── routes.js         (6 endpoints REST)
  └── stock-disposal/
      ├── repository.js     (Request CRUD, types: scrap/donation/expired)
      ├── service.js        (Approve/Execute workflow)
      └── routes.js         (6 endpoints REST)
```

#### Base de Données
```
db/migrations/
  └── 202604040001_add_warehouses_and_transfers.js
      ✅ warehouses (id, name, location, is_active, timestamps)
      ✅ warehouse_locations (ref, zone, capacity)
      ✅ stock_by_location (denormalisé pour perf)
      ✅ internal_transfers + items
      ✅ warehouse_transfers + items  (status: pending/shipped/received)
      ✅ stock_disposal_requests + items (types: scrap/donation/return/expired)
```

#### RBAC Étendu
```
warehouses.view, .create, .update, .delete
internal_transfers.view, .create, .approve, .cancel
warehouse_transfers.view, .create, .ship, .confirm_receipt, .cancel
disposal.view, .request, .approve, .execute, .reject
```

### Tests à Valider
- [ ] CREATE warehouse avec du stock initial
- [ ] TRANSFER interne (pending → completed)
- [ ] TRANSFER inter-dépôts (pending → shipped → received)
- [ ] DISPOSAL approval + execution
- [ ] Erreurs : stock insuffisant, dépôts invalides
- [ ] Permissions RBAC par rôle (ADMIN, MANAGER, AGENT)

### Frontend Pages (À créer)
- `WarehousesPage.jsx` - CRUD dépôts, vue stock
- `InternalTransfersPage.jsx` - Gestion transferts internes
- `WarehouseTransfersPage.jsx` - Gestion transferts inter-dépôts
- `StockDisposalPage.jsx` - Demandes d'élimination

---

## Phase 5.2 - Chaîne d'Achats

**Durée :** Semaines 3-5 (3 sprints)

### Modules à Ajouter

#### 6. Purchase Requests (Nouvelle)
Demandes d'achat formelles adressées aux fournisseurs.

```
src/modules/purchase-requests/
  ├── repository.js    (CRUD requests, items)
  ├── service.js       (Validation, approval)
  └── routes.js        (8 endpoints)

Tables:
  purchase_requests (id, requester_id, status: pending/approved/quoted/cancelled)
  purchase_request_items (id, request_id, product_id, qty, specs)
```

#### 7. Quote Analysis (Nouvelle)
Comparaison et scoring des offres fournisseurs.

```
src/modules/quote-analysis/
  ├── repository.js    (Offres, scoring, award)
  ├── service.js       (Compare pricing, lead times, rating)
  └── routes.js        (6 endpoints)

Tables:
  quotes (id, request_id, supplier_id, total_price, lead_time, delivery_date)
  quote_items (id, quote_id, product_id, unit_price, qty)
```

#### 8. Purchases (Extension)
Intégration avec offres. Réception comme module dédié.

```
src/modules/purchases/
  ├── repository.js    (AJOUTER quote_id, warehouse_id_receipt)
  ├── service.js       (Étendre createFromQuote)
  └── routes.js        (Nouvelles routes)

Migration:
  ALTER TABLE purchases ADD COLUMN quote_id INT, warehouse_id_receipt INT
```

#### 9. Receivings (Nouvelle)
Suivi détaillé des livraisons et réceptions.

```
src/modules/receivings/
  ├── repository.js    (CRUD receivings, items, validation)
  ├── service.js       (Verify, reject, partial)
  └── routes.js        (8 endpoints)

Tables:
  receivings (id, purchase_id, received_date, status: pending/complete/rejected)
  receiving_items (id, receiving_id, purchase_item_id, qty_received, condition)
```

### Migration Nouvelle
```
db/migrations/202604070002_add_purchase_chain.js
  ✅ purchase_requests + items
  ✅ quotes + items
  ✅ receivings + items (quality checks)
  ✅ ALTER purchases (ajouter quote_id, warehouse_id_receipt)
  ✅ INDEX sur statuts, dates
```

### Flux d'Utilisation
1. AGENT crée demande d'achat
2. MANAGER approuve
3. Fournisseur envoie 2-3 offres
4. MANAGER compare et attribue
5. Bon de commande généré automatique
6. Réception partielle ou complète
7. Facture rapprochée avec commande

### RBAC Nouveau
```
purchase_requests.view, .create, .approve
quotes.view, .compare, .award
purchases.create_from_quote
receivings.view, .create, .verify, .reject
```

---

## Phase 5.3 - Finances

**Durée :** Semaines 6-7 (2 sprints)

### Modules à Ajouter

#### 14. Payment Requests (Extension des Payments)
Factures fournisseurs et rapprochement AP.

```
src/modules/payments/
  ├── repository.js    (Étendre : invoices, terms, tracking)
  ├── service.js       (Reconcile invoice vs purchase)
  └── routes.js        (Nouvelles routes)

Tables:
  payment_requests (id, purchase_id, invoice_num, amount, due_date, status)
  payment_terms (id, payment_request_id, term_type, discount_pct, discount_date)
```

#### 15. Budgets (Nouvelle)
Prévisions et suivi d'engagement.

```
src/modules/budgets/
  ├── repository.js    (CRUD budgets, lines, tracking)
  ├── service.js       (Forecast, spending alerts)
  └── routes.js        (8 endpoints)

Tables:
  budgets (id, year, department_id, amount_allocated)
  budget_lines (id, budget_id, category, amount_budgeted)
  budget_tracking (id, budget_id, spent_ytd, forecast, status)
```

### Flux
1. ADMIN crée budget annuel par département
2. MANAGER suit engagement vs budget
3. À chaque achat : montant déduit du budget
4. Alerte si > 80% consommé
5. Rapport mensuel d'engagement

### RBAC Nouveau
```
payment_requests.view, .create, .reconcile, .approve
budgets.view, .create, .edit, .view_spending
```

---

## Phase 5.4 - Intelligence & Traçabilité

**Durée :** Semaines 8-9 (2 sprints)

### Modules à Ajouter

#### 17. Alerts (Nouvelle)
Règles intelligentes et notifications.

```
src/modules/alerts/
  ├── repository.js    (Rules, logs, timings)
  ├── service.js       (Trigger, dismiss, escalate)
  └── routes.js        (8 endpoints)

Tables:
  alert_rules (id, type, entity, threshold, action, is_active)
  alert_logs (id, rule_id, entity_type, entity_id, triggered_at, resolved_at)
```

**Types d'alertes:**
- Stock faible (qty < reorder_point)
- Budget dépassé
- Délai de livraison dépassé
- Facture non payée à date+7
- Transfert multi-jours sans réception

#### 18. Documents (Nouvelle)
DMS intégré. Upload, indexation, attributs.

```
src/modules/documents/
  ├── repository.js    (CRUD, search, tagging)
  ├── service.js       (Upload, scan, security)
  └── routes.js        (10 endpoints)

Tables:
  documents (id, type, entity_type, entity_id, file_url, created_by, size)
  document_tags (id, document_id, tag, category)
```

**Types :** BC, Facture, Bon livraison, SDS, Contrat fournisseur

### RBAC Nouveau
```
alerts.view, .acknowledge, .configure
documents.view, .upload, .tag, .share, .delete
```

---

## Phase 5.5 - Paramétrage Global

**Durée :** Semaine 10 (1 sprint)

### Module à Ajouter

#### 3. Settings (Nouvelle)
Configuration centralisée.

```
src/modules/settings/
  ├── repository.js    (Get/Set config pairs)
  ├── service.js       (Validation, defaults)
  └── routes.js        (4 endpoints)

Tables:
  settings (id, key, value, type, description, edited_by)
```

**Configurations :**
- Devises, arrondis
- Délais de paiement défaut
- Seuils stocks (reorder, min)
- Paramètres alertes
- Niveaux de détail logs

### RBAC Nouveau
```
settings.view
settings.edit      (ADMIN only)
```

---

## Résumé des Livrables

### Backend Complet (27 Nouveaux Fichiers)
- 18 modules × (repository.js + service.js + routes.js)
- ~1800 lignes de code métier
- ~60 endpoints REST
- ~3000 lignes de migrations

### Frontend (15 Pages Nouvelles)
- 15 × `Page.jsx` (~300 lignes/page)
- ~4500 lignes React
- Cohérence TailwindCSS, formulaires Zod
- Permissions masquées à la source

### Tests & Docs
- 60+ tests d'intégration backend
- 20+ cas de test frontend E2E
- MODULES_STRUCTURE.md
- RBAC_MATRIX.md
- DECISIONS.md (mises à jour)

### DB Schema
- 35+ tables nouvelles
- 100+ index
- 150+ contraintes FK
- Migrations reversible

---

## Critères d'Acceptation par Phase

### Phase 5.1 ✅
- [x] Backend compile sans erreur
- [x] 4 modules structurés (routes/services/repos)
- [x] Migration crée toutes les tables
- [x] RBAC intégré dans chaque route
- [ ] Frontend pages CRUD créées
- [ ] Tests E2E spécifiques Phase 5.1

### Phase 5.2
- [ ] Chaîne d'achats complète (demande → offre → BC → réception)
- [ ] Offres comparables et scoring
- [ ] Réception partielle fonctionnelle

### Phase 5.3
- [ ] Budget créé et suivi
- [ ] Factures rapprochées
- [ ] Alertes budget déclenché

### Phase 5.4
- [ ] 10+ règles d'alerte configurables
- [ ] Documents uploadés/indexés
- [ ] Recherche de docs fonctionnelle

### Phase 5.5
- [ ] Paramètres modifiables sans redémarrage
- [ ] Intégration UI complète
- [ ] Tous les tests passent

---

## Timeline Estimée

```
Semaine  1-2  | Phase 5.1 [████████████] Entrepôts ✅
Semaine  3-5  | Phase 5.2 [████████████████] Chaîne d'achats
Semaine  6-7  | Phase 5.3 [████████] Finances
Semaine  8-9  | Phase 5.4 [████████] Intelligence
Semaine   10  | Phase 5.5 [████] Paramétrage
         11-12 | Stabilisation, tests, docs
```

**Total :** 10 semaines de développement + 2 semaines de stabilisation

---

## Logs de Synchronisation Offline

Les opérations restent tracées dans `sync_queue` automatiquement:
- Tous les CRUD (create, update, delete)
- Tous les changements de statut
- Tous les mouvements de stock
- Timestamps client + request_id pour résolution conflits

**Exemple :**
```json
{
  "table_name": "warehouse_transfers",
  "operation": "UPDATE",
  "payload": { "id": 42, "status": "shipped" },
  "created_by": 5,
  "operation_id": "client-uuid-123",
  "created_at": "2026-04-19T10:30:00Z"
}
```

---

## Prochaines Étapes Immédiates

1. ✅ Créer MODULES_STRUCTURE.md
2. ✅ Créer RBAC_MATRIX.md
3. ✅ Créer Phase 5.1 backend complet
4. ✅ Créer migration 202604040001
5. ⬜ Créer pages frontend Phase 5.1
6. ⬜ Tests d'intégration Phase 5.1
7. ⬜ Valider avec PostgreSQL local
8. ⬜ Démarrer Phase 5.2

