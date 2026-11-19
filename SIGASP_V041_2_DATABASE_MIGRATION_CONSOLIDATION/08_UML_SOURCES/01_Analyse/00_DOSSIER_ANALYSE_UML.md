# SIGASP — Dossier complet d'analyse et conception UML

Version UML-FINAL-01 — 29 août 2026

## 1. Objet
Ce dossier formalise le modèle fonctionnel et comportemental cible de SIGASP pour la gestion intégrée Achats & Stock. Il est fondé sur le cahier des charges fourni et ne constitue pas un audit des 365 routes existantes.

## 2. Principes structurants verrouillés
1. Stock transactionnel : toute opération ayant un impact stock produit un mouvement traçable et une écriture ledger.
2. Transferts : cycle source → sortie → transport → réception destination → clôture.
3. Workflow : validation configurable, hiérarchie, délégation, escalade et historique.
4. Procurement : demande → consultation → offres → analyse → sélection → BC → réception → paiement.
5. Lots : lot et expiration lorsque le produit l'exige.
6. Finance : budget, engagement, paiement et intégration comptable.
7. Triangulation : rapprochement stock / services / revenus et production d'écarts.
8. Offline : opérations locales, synchronisation, idempotence et gestion des conflits.

## 3. Acteurs
Demandeur, Approvisionneur, Magasinier, Validateur, Finance, Administrateur, Direction, Fournisseur, Système comptable, Système S&E et service de notification.

## 4. Modules
Administration/Sécurité ; Référentiels ; Achats ; Stock ; Lots ; Workflow ; Finance ; Reporting ; Triangulation ; Import/Export ; API ; Offline/Sync ; Audit/Archivage.

## 5. Processus de référence
### Purchase-to-Pay
Demande d'achat → Validation → Consultation → Offres → Analyse → Sélection → Bon de commande → Réception → Engagement/Paiement → Clôture.

### Stock-to-Consume
Demande de stock → Validation → Disponibilité → Préparation → Sortie → Mouvement/Ledger → Consommation.

### Stock Transfer
Demande → Validation → Réservation source → Sortie → Transport → Réception destination → Entrée → Clôture.

### Inventory
Planification → Comptage → Écart → Justification → Ajustement validé → Mouvement → Ledger → Clôture.

### Offline
Opération locale → PENDING → Synchronisation → Idempotence → Validation → Conflit éventuel → Transaction → APPLIED/REJECTED.

## 6. Les 19 diagrammes
### Use Cases
UC_01_GLOBAL, UC_02_PROCUREMENT, UC_03_INVENTORY, UC_04_WORKFLOW, UC_05_OFFLINE_INTEGRATION.

### Activities
ACT_06_PURCHASE_TO_PAYMENT, ACT_07_STOCK_REQUEST, ACT_08_RECEIPT_CUMP, ACT_09_TRANSFER, ACT_10_INVENTORY_ADJUSTMENT, ACT_11_QUARANTINE_DISPOSAL, ACT_12_OFFLINE_SYNC.

### Sequences
SEQ_13_APPROVAL, SEQ_14_STOCK_MOVEMENT, SEQ_15_OFFLINE_SYNC.

### State Machines
STATE_16_PURCHASE_REQUEST, STATE_17_STOCK_REQUEST, STATE_18_PURCHASE_ORDER, STATE_19_WORKFLOW_APPROVAL.

## 7. Règles métier
- Une opération soumise au workflow ne devient effective qu'après validation du niveau requis.
- En absence d'autorisateur, le système recherche une délégation ou escalade.
- Une sortie ne doit pas rendre le stock disponible négatif sauf règle explicitement paramétrée.
- Un mouvement validé est immuable ; une correction passe par une nouvelle opération.
- Toute opération stock est reconstituable via mouvement + ledger.
- Les lots et dates d'expiration sont contrôlés lorsque requis.
- Le CUMP est recalculé selon la règle de valorisation retenue.
- Un transfert affecte le site source et le site destination.
- Une opération offline est idempotente via client_operation_id.
- Les actions critiques sont auditées.
- Les référentiels couvrent produits, unités, fournisseurs approuvés, bailleurs, centres de coût et projets.
- La triangulation doit produire des écarts exploitables.

## 8. Architecture comportementale
Frontend → API → Services métier → PostgreSQL.
Services transverses : Workflow, Audit, Notification, Offline/Sync, Import/Export et Intégration.
Les opérations stock sont transactionnelles et produisent mouvement + ledger + audit.

## 9. Matrice de traçabilité
| Exigence | UML | Statut |
|---|---|---|
| Demande d'achat | UC_02, ACT_06, STATE_16 | Couverte |
| Demande de cotation | UC_02, ACT_06 | Couverte |
| Bon de commande | UC_02, STATE_18 | Couverte |
| Paiement | UC_02, ACT_06 | Couverte |
| Validation / escalade | UC_04, SEQ_13, STATE_19 | Couverte |
| Lots / expiration | UC_03, ACT_08, ACT_11 | Couverte |
| Transferts | UC_03, ACT_09 | Couverte |
| Inventaire | ACT_10 | Couverte |
| CUMP | ACT_08, ACT_10, SEQ_14 | Couverte |
| Offline | UC_05, ACT_12, SEQ_15 | Couverte |
| API / CSV / Excel | UC_05 | Couverte |
| Triangulation | Reporting / modèle métier | À détailler |
| Pièces justificatives | Procurement / Workflow | À détailler |
| Champs personnalisables | Administration | À détailler |

## 10. Points à verrouiller avant DDL
Numérotation documentaire ; formule CUMP exacte ; FEFO/FIFO si retenu ; multi-devise ; arrondis ; seuils d'approbation ; politique de stock négatif ; résolution des conflits offline ; conservation documentaire ; modèle exact de triangulation ; mappings comptabilité/S&E ; RLS PostgreSQL ; stratégie d'idempotence/reprise.

## 11. Critères de cohérence
Chaque acteur possède des cas d'utilisation ; chaque processus critique possède une Activity ; chaque transaction critique possède une Sequence ; chaque cycle de vie majeur possède une State Machine ; les transitions et transactions sont alignées sur le modèle de classes et le PostgreSQL final ; les opérations critiques sont auditées.

## 12. Conclusion
Le dossier UML constitue le contrat de conception entre cahier des charges, modèle de classes, PostgreSQL et implémentation. La suite logique est la consolidation du Class Diagram et du PostgreSQL final, puis la traduction des règles critiques en contraintes, triggers, fonctions transactionnelles et tests de recette.
