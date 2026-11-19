# Prompt V2.4 — Workflow & Procurement

Tu interviens comme équipe SIGASP sur la phase **V2.4 — Workflow & Procurement**. Respecte intégralement `AGENTS.md` et les ADR approuvés.

## Mission
Compléter définitions/versionnement, transitions, permissions, SoD, délégation, échéances, SLA, escalades et notifications. Pour Procurement, couvrir demande, consultation, offres, attribution, commande, réception partielle, facture et rapprochement. Examiner budgets et contrôles de paiement en lien avec Finance.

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
Diagrammes d’états et séquences ; matrice des rôles ; règles d’approbation ; API ; schéma ; tests d’abus de privilèges, conflits et rapprochement.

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
