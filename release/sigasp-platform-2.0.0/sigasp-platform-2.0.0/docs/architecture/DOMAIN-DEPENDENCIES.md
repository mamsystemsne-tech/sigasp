# Carte des domaines et dépendances

| Ordre | Domaine | Dépendances structurantes | Invariants majeurs |
|---|---|---|---|
| 1 | Stock | Tenant, utilisateur, produit/unité minimal, entrepôt et emplacement | Quantité, disponibilité par emplacement, ledger append-only |
| 2 | Transferts | Stock, entrepôts, emplacements, Workflow facultatif | Transfert interne same-warehouse atomique, idempotent, audité et approbation optionnelle; inter-entrepôts/réception/écart restent à livrer |
| 3 | Workflow | Identité, permissions, audit | Définitions, transitions, affectations/délégations, échéances explicites et détection des retards; SLA automatiques, escalades et notifications restent à livrer |
| 4 | Procurement | Fournisseurs, produits, Workflow, budget à venir | Demandes, offres, attribution et commandes; réceptions partielles et rapprochement facture sont livrés; budgets, portail et intégration stock/Lots restent à livrer |
| 5 | Lots | Produits, stock, mouvements, transferts | Traçabilité par lot/expiration, rappels, soldes par lot; réceptions/chaîne du froid à intégrer |
| 6 | Finance | Comptes, budgets, achats, ventes, paiements | Débit=crédit si comptabilité activée, devise, clôture, audit |
| 7 | Triangulation | Référentiels, achats, réceptions, factures, paiements | Rapprochement 3 voies, tolérances, exceptions et validation |
| 8 | Offline | Tous domaines concernés, identité, Stock/Procurement/Finance | Inbox/outbox idempotentes, séquence par appareil et reprise de commandes append-only; réplication générique/version par entité et conflits/tombstones métier restent à livrer |

Le workflow est placé en troisième position dans l'ordre de construction demandé. Son contrat d'approbation minimal est déjà réutilisé par Transferts et Procurement; affectations/délégations nominatives, échéances explicites et détection à la lecture des retards sont livrées. SLA automatiques, escalades et notifications restent dans l'enrichissement du domaine Workflow.
