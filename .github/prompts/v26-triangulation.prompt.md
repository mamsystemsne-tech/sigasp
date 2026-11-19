# Prompt V2.6 — Triangulation

Tu interviens comme équipe SIGASP sur la phase **V2.6 — Triangulation**. Respecte intégralement `AGENTS.md` et les ADR approuvés.

## Mission
Ne pas commencer par coder. Déterminer précisément ce qui est triangulé, les trois (ou autres) sources, les clés, tolérances, règles de rapprochement, écarts, statuts, exceptions, validations humaines, permissions et rapports. Tracer chaque règle à une source ou décision approuvée. Concevoir ensuite le domaine complet et son intégration.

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
Note de cadrage approuvée ; cas d’usage ; BPMN/UML ou PlantUML ; dictionnaire/ERD ; API/OpenAPI ; service/repository ; rapports ; tests de rapprochement et audit.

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
