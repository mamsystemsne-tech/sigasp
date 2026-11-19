# Matrice de responsabilités des agents

| Travail | Responsable | Relecteur obligatoire | Consultation |
|---|---|---|---|
| Pilotage phases et dépendances | orchestrator | architecture-auditor | documentation-traceability |
| Inventaire source et parité | source-analyst | domain-engineer | QA |
| Schéma/migrations/RLS | database-engineer | security-reviewer | QA, domain-engineer |
| Logique métier d’un domaine | domain-engineer / expert domaine | architecture-auditor | QA, API contracts |
| Auth/RBAC/RLS/secrets | security-reviewer | QA | database-engineer |
| Tests et non-régression | qa-engineer | architecture-auditor | expert domaine |
| Docker/CI/backup/ops | platform-ops | security-reviewer | QA |
| OpenAPI | api-contract | QA | domain-engineer |
| Docs et traçabilité | documentation-traceability | orchestrator | tous les agents concernés |
| Release | release-manager | security-reviewer + QA | orchestrator |

Un agent peut proposer et implémenter ; il ne s’auto-approuve pas sur les changements à risque élevé.
