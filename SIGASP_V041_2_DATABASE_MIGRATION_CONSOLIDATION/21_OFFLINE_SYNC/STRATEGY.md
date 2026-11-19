# Stratégie Offline

## Modèle
1. commande créée localement ;
2. attribution d'un identifiant client ;
3. mise en file ;
4. synchronisation ;
5. contrôle d'idempotence ;
6. validation serveur ;
7. accusé de réception ;
8. résolution de conflit si nécessaire.

## Règles
- le serveur reste l'autorité finale ;
- les opérations doivent être rejouables ;
- aucun doublon ne doit être créé ;
- les conflits doivent être auditables ;
- la résolution doit être visible à l'utilisateur.
