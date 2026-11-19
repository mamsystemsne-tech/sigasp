# Matrice de sécurité

| Exigence | Architecture | Base de données | API | Test |
|---|---|---|---|---|
| Authentification | Identity | Utilisateur actif | Token/session | SEC01 |
| RBAC | Rôles | user_role | Autorisation | SEC02 |
| Séparation tâches | Workflow | Contrôles métier | Policy | SEC03 |
| Audit | Audit service | audit.event | Middleware | SEC04 |
| Traçabilité | Correlation ID | source_event | Headers | SEC05 |
| Sauvegarde | Procédure | PostgreSQL | N/A | SEC06 |
