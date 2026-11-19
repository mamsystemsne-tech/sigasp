# Analyse de la référence `apps-package.zip`

Archive ZIP : 457 entrées, environ 2,84 Mo, intégrité ZIP valide. Les noms d'entrées sont majoritairement séparés par `\` (convention Windows), à normaliser à l'extraction.

Architecture observée : API Fastify + Knex + PostgreSQL; web React/Vite; pilote Next; packages contracts/database/design-system; infra Docker; agents/prompts; documentation.

Inventaire mesuré : 51 migrations Knex, 1 seed, 49 dossiers/modules API, 305 fichiers `.js`, 52 `.jsx`, 40 fichiers de tests backend, 6 tests E2E web, 2 tests pilote Prisma, 44 fichiers Markdown.

Décision : conserver les règles métier, contrats, contraintes, index, RLS et scénarios test après revue. Remplacer les routes Fastify par contrôleurs NestJS. Ne pas importer Prisma comme deuxième autorité. Ne pas lancer directement les migrations source dans la base neuve : collisions de préfixes identifiées et historique non consolidé.

Risques repérés dans les migrations source : préfixes dupliqués `202604060001`, `202605170001`, `202605180001`; des migrations de sécurité/RLS doivent être relues ensemble; la source est évolutive et certains changements de schéma sont des réconciliations historiques.
