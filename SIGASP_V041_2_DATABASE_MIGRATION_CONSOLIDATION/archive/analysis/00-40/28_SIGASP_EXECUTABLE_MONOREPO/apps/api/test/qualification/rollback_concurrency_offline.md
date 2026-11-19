# Tests complémentaires

## Rollback
Injecter une erreur après la première mutation d'une transaction et vérifier
qu'aucune mutation partielle ne subsiste.

## Concurrence
Lancer plusieurs sorties sur le même article et vérifier :
- absence de stock négatif ;
- absence de double consommation ;
- cohérence des couches.

## Offline
Vérifier le comportement explicite du client :
- erreur réseau lisible ;
- aucune confirmation fictive ;
- reprise contrôlée.
