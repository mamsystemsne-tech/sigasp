# TASK-000 — Fondation initiale

- **Statut :** PARTIAL
- **Date :** 2026-10-19

## Objectif
Créer le squelette propre du nouveau LIBRARY et clarifier que `TEMPLATE/` est une référence seulement.

## Livré
- Instructions racine réécrites pour la nouvelle stack.
- Workspace npm limité à `apps/web`.
- Squelette Next.js App Router en JavaScript.
- Tailwind CSS v4, primitives UI compatibles shadcn, Lucide React.
- Page d'accueil et page de connexion informative en français.
- Modèles Prisma initiaux `User` et `Session`, avec rôles `ADMIN` et `USER`.
- Connexion PostgreSQL configurée via variable d'environnement.
- Route health check.
- Route dashboard bloquée tant que l'authentification n'est pas implémentée.
- Documentation d'architecture et baseline de sécurité.

## Non livré / bloquant
- Authentification et sessions opérationnelles.
- Prisma client généré et migration SQL initiale.
- Entités métier de bibliothèque (livres, exemplaires, prêts, adhérents) : à définir après analyse des exigences historiques.
- Tests fonctionnels, E2E, accessibilité et responsive automatisés.
- Exécution réelle des lint/build/tests non confirmée à cette étape.

## Critères d'acceptation
- [x] `TEMPLATE/` n'est pas une dépendance du workspace applicatif.
- [x] La nouvelle stack est documentée.
- [x] Les routes protégées échouent de manière fermée avant mise en place de l'authentification.
- [ ] Installer les dépendances avec succès.
- [ ] Prisma validate/generate réussis avec un environnement valide.
- [ ] Lint et build réussis.
- [ ] Tests d'interface et de route ajoutés et réussis.

## Statut
`PARTIAL` — squelette initial créé ; les validations d'exécution restent à faire.

## Validation effectuée le 2026-10-19

- `npm run test` : **PASS**, 3 tests Node natifs réussis.
- `node --check` sur la route health, le client Prisma et la configuration Next.js : **PASS**.
- Parsing JSON des manifests et de `components.json` : **PASS**.
- `npm install --ignore-scripts --no-audit --no-fund` : **BLOCKED**, la commande a dépassé le délai disponible et n'a pas installé les dépendances.
- `npm run lint` : **BLOCKED**, `eslint` absent car les dépendances n'ont pas pu être installées.
- `npm run build` : **BLOCKED**, `next` absent.
- `npm run db:generate` : **BLOCKED**, Prisma CLI absent.
- Vérification des secrets : aucun fichier `.env` non exemple ne reste dans le package de travail.

Le test actuel est un test de garde-fous de structure et non une validation d'intégration Next.js/PostgreSQL. La tâche reste `PARTIAL` jusqu'à installation des dépendances et validation complète.
