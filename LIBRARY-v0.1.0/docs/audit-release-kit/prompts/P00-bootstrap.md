# P00 — Bootstrap, gel du périmètre et readiness

**Agent :** A0  
**Mode :** lecture seule  
**Prérequis :** checkout LIBRARY disponible.

Tu es l'orchestrateur d'un audit approfondi et d'une préparation RC. Lis `AGENTS.md`, `AGENT.md`, le README, les manifests de migration, les rapports d'audit disponibles et `package.json` racine + workspace.

Établis :
1. commit SHA, branche, statut Git et date UTC ;
2. versions Node/npm et OS ;
3. inventaire des workspaces, scripts, DB et services nécessaires ;
4. sources de vérité et conflits documentaires ;
5. périmètre métier inclus/exclu ;
6. liste des domaines et des agents responsables ;
7. risques de l'environnement et contrôles impossibles ;
8. stratégie de sauvegarde/rollback si des migrations seront testées.

N'installe rien, ne modifie rien et ne lance aucune commande destructive. Ne copie pas de secret dans le rapport.

**Livrable :** `00-release-plan.md` selon `templates/REPORT-TEMPLATE.md`.

Termine par exactement un statut :
- `READY_FOR_AUDIT`
- `BLOCKED`

Explique chaque blocage et les décisions humaines nécessaires. Ne commence pas les corrections.
