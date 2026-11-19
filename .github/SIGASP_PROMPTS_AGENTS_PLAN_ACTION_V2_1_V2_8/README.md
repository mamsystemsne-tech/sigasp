# SIGASP — Prompts & Agents du plan d’action V2.1 à V2.8

Ce paquet complète l’archive de référence `sigasp-platform-2.0.0(1).zip`. Il ne prétend pas que les travaux des phases sont déjà réalisés. Il fournit les consignes à donner à Copilot/Codex et les rôles d’agents pour conduire les travaux, contrôler les preuves et tenir le backlog.

## Ordre d’exécution obligatoire

| Phase | Objectif | Sortie attendue |
|---|---|---|
| V2.1 | Stabilisation du socle et de la source de vérité | baseline reproductible, inventaire, décisions, backlog priorisé |
| V2.2 | Modèle PostgreSQL canonique | dictionnaire, ERD, contraintes, RLS, migrations Knex |
| V2.3 | Stock et Transferts | règles métier consolidées, transit/réception différée à arbitrer, tests concurrence |
| V2.4 | Workflow et Procurement | workflow complet, séparation des tâches, budgets et rapprochements achats |
| V2.5 | Lots et Finance | traçabilité lots, chaîne du froid selon exigences, intégrations budgétaires/paiements, comptabilité |
| V2.6 | Triangulation | domaine fonctionnel réellement conçu et implémenté, preuves et rapports |
| V2.7 | Offline | réplication métier, versions/tombstones, conflits, reprise et sécurité |
| V2.8 | Certification | E2E, sécurité, sauvegarde/restauration, observabilité, runbooks, release gate |

## Utilisation recommandée
1. Ouvrir le monorepo SIGASP de référence dans VS Code.
2. Copier `AGENTS.md` à la racine du monorepo (ou fusionner sans supprimer les règles existantes).
3. Copier `.github/agents/` et `.github/prompts/` dans le même emplacement du monorepo.
4. Commencer par `00-orchestrateur-plan-action.prompt.md` puis lancer une seule phase à la fois.
5. Pour chaque tâche, demander d’abord l’analyse et le plan, puis autoriser les modifications après revue du plan.
6. Faire contrôler chaque lot par `qa-engineer`, `security-reviewer` et `architecture-auditor` selon son impact.

## Règle d’or
Aucun agent ne peut déclarer une fonctionnalité « terminée » sur la seule base de code généré. « Terminé » signifie : exigences tracées, code intégré, migrations exécutées sur base jetable, tests pertinents réellement exécutés, résultats consignés, documentation synchronisée et aucun écart P0/P1 non accepté.

## Limites connues reprises de l’audit de l’archive
- Les 49 modules historiques Fastify ne sont pas tous portés fonctionnellement.
- Le schéma métier canonique doit être reconstruit et validé par domaine.
- Triangulation est enregistrée comme module mais n’est pas encore un domaine livré complet.
- Les migrations historiques ne doivent pas être considérées comme rejouées ni validées.
- Les lacunes mentionnées dans le statut exécutif de l’archive restent des éléments à vérifier, pas des fonctionnalités acquises.

Les agents doivent relire le statut exécutif à chaque début de session et actualiser ces constats à partir du dépôt courant.
