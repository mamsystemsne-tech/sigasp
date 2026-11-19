# Matrice d'exécution AT01–AT12

| ID | Scénario | Précondition | Résultat attendu | Statut | Preuve |
|---|---|---|---|---|---|
| AT01 | Login valide | utilisateur actif | token délivré | NOT-RUN | |
| AT02 | Sans token | API protégée | 401/403 | NOT-RUN | |
| AT03 | RBAC | rôle insuffisant | accès refusé | NOT-RUN | |
| AT04 | Demande achat | données valides | DRAFT créé | NOT-RUN | |
| AT05 | Workflow | DRAFT/SUBMITTED | transition contrôlée | NOT-RUN | |
| AT06 | Commande | demande APPROVED | commande créée | NOT-RUN | |
| AT07 | Réception | commande valide | stock layer créé | NOT-RUN | |
| AT08 | FIFO | couches disponibles | ancien stock consommé | NOT-RUN | |
| AT09 | FEFO | dates expiration | premier expirant consommé | NOT-RUN | |
| AT10 | Finance | règle active | débit = crédit | NOT-RUN | |
| AT11 | Rollback | erreur injectée | aucune mutation partielle | NOT-RUN | |
| AT12 | Concurrence | sorties parallèles | aucune double consommation | NOT-RUN | |
