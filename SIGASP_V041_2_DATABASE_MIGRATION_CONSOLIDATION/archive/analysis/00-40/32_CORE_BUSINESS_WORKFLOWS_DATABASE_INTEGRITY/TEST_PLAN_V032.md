# Tests V032

## Achats
- demande sans ligne refusée
- quantité négative refusée
- demande + lignes atomiques
- transition invalide refusée

## Stocks
- réception crée une couche
- FIFO consomme l'ancien stock
- FEFO consomme l'échéance la plus proche
- stock insuffisant refuse l'opération
- verrouillage transactionnel

## Finance
- moins de deux lignes refusé
- écriture déséquilibrée refusée
- écriture équilibrée acceptée

## PostgreSQL
- migrations
- contraintes
- rollback
- concurrence
