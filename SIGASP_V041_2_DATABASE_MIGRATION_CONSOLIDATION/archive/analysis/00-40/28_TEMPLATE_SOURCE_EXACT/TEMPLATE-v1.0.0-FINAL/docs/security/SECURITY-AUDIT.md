# Audit sécurité

**Date :** 2026-09-04
**Statut :** PARTIAL, validations finales à rejouer.

## Contrôles constatés

- Authentification backend et sessions portées par `apps/api`.
- Requêtes persistantes construites avec Knex/query builder.
- CORS configuré pour les origines locales documentées.
- Les secrets runtime sont fournis par l’environnement ; le seed contient uniquement un mot de passe de développement documenté.
- Les fichiers `.env` ne doivent jamais être inclus dans le package.

## À rejouer avant PASS

- `npm run lint`
- `npm test`
- `npm run build`
- audit de dépendances production
- intégration PostgreSQL et E2E auth
- inspection du ZIP extrait

Aucun résultat de commande non exécutée n’est déclaré PASS dans ce rapport.
