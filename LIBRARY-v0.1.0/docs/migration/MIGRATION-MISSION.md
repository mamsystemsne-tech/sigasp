# Mission de migration Gull → LIBRARY

## Objectif
Migrer Gull vers l’application LIBRARY en conservant les écrans, comportements, navigation, assets et contrats utiles, tout en modernisant la structure et la maintenabilité. Ne pas construire une application de gestion de livres.

## Sources à consulter
- `TEMPLATE/gull/` : référence visuelle et fonctionnelle.
- `TEMPLATE/docs/ROUTE-MAP.json` : carte de routes historique.
- `TEMPLATE/docs/SOURCE-MANIFEST.json` : inventaire source.
- `TEMPLATE/docs/IMPLEMENTATION-INVENTORY.json` : inventaire de l’implémentation historique.
- `TEMPLATE/docs/ASSET-MANIFEST.json` : références des assets.
- `TEMPLATE/docs/API-CONTRACTS.md` : contrats API historiques.
- `TEMPLATE/docs/MIGRATION-EXECUTION-PLAN.md` et `TEMPLATE/docs/codex-tasks/` si présents : ordre des tâches.

## Gate initial — TASK-MIG-000
1. Vérifier les fichiers d’instructions root et imbriqués.
2. Extraire la liste des routes/pages Gull et leur équivalent éventuel dans `TEMPLATE/apps/web`.
3. Établir la matrice source → cible pour `apps/web`, en indiquant `NOT_STARTED`, `IN_PROGRESS`, `MIGRATED`, `VERIFIED` ou `BLOCKED`.
4. Inventorier les assets et interactions par écran.
5. Relier les appels API à leurs contrats et modèles de données.
6. Identifier les écarts de stack (Tailwind/shadcn/Lucide cible versus MUI historique ; Prisma cible potentielle versus Fastify/Knex existants).
7. Proposer un ordre de migration basé sur les dépendances, sans modifier les sources historiques.
8. Produire `REPORT.md` avec les preuves et les tâches suivantes.

## Critères d’acceptation
- Les routes source et cible sont traçables.
- Les écarts et les décisions d’architecture sont documentés.
- Aucun écran n’est déclaré migré sur la seule base de son existence.
- Les commandes et tests sont rapportés uniquement s’ils ont été exécutés.
- Les sources Gull et le template historique restent préservés.
