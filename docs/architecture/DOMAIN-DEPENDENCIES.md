# Carte des domaines et dépendances

| Ordre | Domaine | Dépendances structurantes | Invariants majeurs |
|---|---|---|---|
| 1 | Stock | Tenant, utilisateur, produit/unité minimal, entrepôt et emplacement | Quantité, disponibilité par emplacement, ledger append-only; référentiel d'unités, seuils, inventaire physique et ajustements restent à spécifier |
| 2 | Transferts | Stock, entrepôts, emplacements, Workflow facultatif | Transfert interne et inter-entrepôts immédiat, atomique, idempotent et audité; Workflow facultatif; expédition/réception différée, stock en transit et écarts restent à spécifier |
| 3 | Workflow | Identité, permissions, audit | Définitions, transitions, affectations/délégations, échéances explicites et détection des retards; SLA automatiques, escalades et notifications restent à livrer |
| 4 | Procurement | Fournisseurs, produits, Workflow, budget à venir | Demandes, offres, attribution et commandes; réceptions partielles atomiques vers Stock pour lignes produit, unités identiques, quantités entières, emplacement physique et lot existant; budgets, portail, création/ventilation multi-lots restent hors périmètre |
| 5 | Lots | Produits, stock, mouvements, transferts | Traçabilité par lot/expiration, rappels, soldes par lot et réception Procurement vers lot existant; chaîne du froid et création/ventilation de lots à la réception restent hors périmètre |
| 6 | Finance | Comptes, budgets, achats, ventes, paiements | Journaux équilibrés, budgets de charges, devise unique et audit; FX, clôture et rapprochement bancaire restent à spécifier |
| 7 | Triangulation | Référentiels, achats, réceptions, factures, paiements | Matching strict de facture déjà présent dans Procurement; tolérances, exceptions et contrat trois voies restent à définir |
| 8 | Offline | Tous domaines concernés, identité, Stock/Procurement/Finance | Inbox/outbox idempotentes, séquence par appareil et commandes allowlistées; réplication générique/version par entité et tombstones métier restent à livrer |

Le workflow est placé en troisième position dans l'ordre de construction demandé. Son contrat d'approbation minimal est déjà réutilisé par Transferts et Procurement; affectations/délégations nominatives, échéances explicites et détection à la lecture des retards sont livrées. SLA automatiques, escalades et notifications restent dans l'enrichissement du domaine Workflow. Les analyses de frontières métier sont consignées dans [V23](../roadmap/V23-TRANSFER-SOURCE-ANALYSIS.md), [V24](../roadmap/V24-WORKFLOW-PROCUREMENT-SOURCE-ANALYSIS.md) et [V25–V27](../roadmap/V25-V27-DOMAIN-GAP-ANALYSIS.md).
