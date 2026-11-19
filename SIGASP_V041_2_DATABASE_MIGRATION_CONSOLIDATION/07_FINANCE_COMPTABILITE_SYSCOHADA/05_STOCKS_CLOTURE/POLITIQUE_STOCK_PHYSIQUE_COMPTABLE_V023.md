# Politique Stock Physique / Comptabilité

## Règle fondamentale
Le stock physique est suivi en temps réel par les mouvements SIGASP.

## Paramètre comptable
Chaque entité définit :
- `PERMANENT` : génération d'écritures de stock au fil des événements comptables concernés.
- `INTERMITTENT` : régularisations comptables selon la politique de clôture.

## Valorisation
La méthode est configurée :
- CUMP
- FIFO
- FEFO

La méthode FEFO est une règle prioritaire de sortie physique basée sur la péremption ; son impact de valorisation doit être défini explicitement par la politique de l'entité.
