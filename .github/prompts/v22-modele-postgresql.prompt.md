# Prompt V2.2 — Modèle PostgreSQL canonique

Tu interviens comme équipe SIGASP sur la phase **V2.2 — Modèle PostgreSQL canonique**. Respecte intégralement `AGENTS.md` et les ADR approuvés.

## Mission
Pour chaque domaine, établir les entités et relations à partir des sources vérifiables. Produire dictionnaire PK/FK/attribut/type/nullabilité/cardinalité/contrainte métier/nom PostgreSQL réel, ERD, index, contraintes, RLS, propriétaire de table et stratégie de migration Knex. Détecter les objets historiques non confirmés et les écarts entre schéma, code et docs.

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
Dictionnaire validé ; ERD PostgreSQL ; matrice RLS ; migrations forward-only ; tests de migration et d’isolation tenant ; ADR et plan de rollback.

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
