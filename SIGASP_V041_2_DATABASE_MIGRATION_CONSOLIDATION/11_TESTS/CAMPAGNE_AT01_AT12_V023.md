# Campagne AT01–AT12 — V023

## Format obligatoire
Chaque test comporte : Objectif, Préconditions, Données, Étapes, Résultat attendu, Contrôles SQL, Contrôles comptables, Statut.

### AT01 — Achat
Vérifier la création et la validation d'une demande/commande.

### AT02 — Réception
Vérifier qu'une réception crée un événement de stock traçable.

### AT03 — Valorisation
Vérifier le calcul de valorisation configuré et la conservation des données sources.

### AT04 — Workflow
Vérifier validation, délégation et refus.

### AT05 — Transfert
Vérifier sortie et entrée cohérentes entre sites.

### AT06 — Inventaire
Vérifier ajustement avec justification et piste d'audit.

### AT07 — Quarantaine / élimination
Vérifier blocage des sorties non autorisées et traçabilité.

### AT08 — Offline / synchronisation
Vérifier idempotence, détection de conflit et reprise.

### AT09 — Comptabilisation achat
Vérifier événement → règle → journal → écriture équilibrée.

### AT10 — Clôture / régularisation
Vérifier la politique PERMANENT ou INTERMITTENT et les régularisations.

### AT11 — Rollback
Vérifier qu'une erreur ne laisse aucune écriture ou mouvement partiel.

### AT12 — Concurrence
Vérifier l'intégrité du stock et l'absence de double comptabilisation.

Statuts : PASS / FAIL / BLOCKED.
