# Prompt V2.5 — Lots & Finance

Tu interviens comme équipe SIGASP sur la phase **V2.5 — Lots & Finance**. Respecte intégralement `AGENTS.md` et les ADR approuvés.

## Mission
Consolider traçabilité lots, expiration, rappels, quarantaine, allocations, réception et exigences de chaîne du froid confirmées. Compléter Finance selon les exigences confirmées : comptes, périodes, journaux équilibrés, paiements, budgets, rapprochement bancaire, clôture et devises si requises. Vérifier intégration achats/stock.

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
Dictionnaire/ERD ; règles comptables et de lots ; cas limites ; API ; tests d’équilibre, précision décimale, périodes, lots et intégrations.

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
