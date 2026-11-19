# V042 — AT01–AT12

| ID | Scénario | Preuve attendue |
|---|---|---|
| AT01 | Demande d'achat | DA persistée et état initial conforme |
| AT02 | Approbation | transition d'état + contrôle RBAC |
| AT03 | Bon de commande | PO + lignes + liens DA |
| AT04 | Réception | réception + quantités reçues |
| AT05 | Mouvement de stock | entrée/sortie et journal stock |
| AT06 | FIFO / FEFO | lots sélectionnés selon la règle |
| AT07 | CUMP | calcul conforme à la formule de référence |
| AT08 | Comptabilité SYSCOHADA révisé | écritures + comptes/référentiels contrôlés |
| AT09 | Audit | événements immuables/traçables |
| AT10 | Rollback | absence d'état partiellement engagé |
| AT11 | Concurrence | absence de double consommation incohérente |
| AT12 | Offline / retry | reprise idempotente et absence de doublon |

Formule CUMP de référence :

`CUMP = (Valeur du stock initial + Valeur des entrées) / (Quantité du stock initial + Quantité des entrées)`

Aucun résultat AT n'est réputé PASS avant exécution réelle.
