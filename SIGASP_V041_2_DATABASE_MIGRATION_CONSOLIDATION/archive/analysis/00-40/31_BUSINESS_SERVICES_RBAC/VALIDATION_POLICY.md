# Validation

V031 introduit une politique explicite :

1. valider présence et type ;
2. valider règles de domaine ;
3. appeler le service ;
4. persister ;
5. auditer.

Avant production, les DTO doivent être standardisés avec une bibliothèque de
validation compatible avec NestJS et les contrôleurs doivent retourner des erreurs
métier structurées.
