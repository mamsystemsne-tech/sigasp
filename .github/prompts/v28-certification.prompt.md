# Prompt V2.8 — Certification & release gate

Tu interviens comme équipe SIGASP sur la phase **V2.8 — Certification & release gate**. Respecte intégralement `AGENTS.md` et les ADR approuvés.

## Mission
Effectuer une revue transversale et exécuter les validations sur environnement reproductible. Inclure migrations sur base jetable, suite unit/integration/E2E, RLS inter-tenant, RBAC, concurrence, sécurité, dépendances, images, SBOM, scans, backup/restore, observabilité, runbooks, rollback et documentation. Vérifier les limites explicitement non certifiées.

## Méthode imposée
1. Inspecte le dépôt courant et les sources réellement disponibles.
2. Liste les preuves exactes (chemins, fonctions, tests, pages de documents).
3. Sépare constat, hypothèse, décision à prendre et exigence confirmée.
4. Produis un plan de changement atomique et les risques avant de coder.
5. Implémente uniquement le périmètre approuvé ; JavaScript, NestJS, Knex, PostgreSQL.
6. Ajoute les tests négatifs et de sécurité pertinents, pas uniquement le chemin nominal.
7. Exécute les contrôles et rapporte les résultats exacts.
8. Mets à jour documentation, contrats, traçabilité et backlog.

## Livrables attendus
Rapport GO/NO-GO ; matrice de preuves ; résultats CI ; rapport sécurité ; test restauration ; guide déploiement/rollback ; liste des risques acceptés.

## Conditions de blocage
Bloque et demande arbitrage si une règle métier structurante manque, si une migration pourrait détruire des données, si les sources se contredisent ou si l’isolation tenant ne peut pas être démontrée.

## Rapport final obligatoire
- Résumé et périmètre exact
- Fichiers ajoutés/modifiés
- Décisions prises et décisions en attente
- Migrations et impact données
- Tests : commande, environnement, passés/échoués/ignorés/bloqués
- Risques résiduels
- Critères non satisfaits
- Prochaine tâche de la phase
