# Stratégie CI/CD

Les fichiers `.github/` et `.gitlab-ci.yml` restent exclus du dossier selon le périmètre.

Pipeline recommandé :

1. Validation Markdown
2. Validation PlantUML
3. Validation SQL
4. Construction base PostgreSQL de test
5. Tests unitaires
6. Tests d'intégration
7. AT01–AT12
8. Tests sécurité
9. Publication des rapports

Aucun artefact ne doit être promu si les contrôles critiques échouent.
