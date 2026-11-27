# AGENT.md — LIBRARY

Lis `AGENTS.md` avant toute tâche. La mission de LIBRARY est la migration et la consolidation du template Gull de `TEMPLATE/` vers l’application cible `apps/` à la racine du dépôt. Ce n’est pas une application métier de gestion de livres.

Pour chaque tâche, inspecte la source Gull et la cible, documente les écarts, implémente, exécute les validations disponibles et rédige un rapport avec les preuves réelles. Préserve `TEMPLATE/` comme référence historique. Stack cible UI : Next.js App Router, JavaScript, Tailwind CSS, shadcn/ui et Lucide React. Pour le backend et les données, réutilise les contrats existants lorsque c’est pertinent et documente toute décision de migration vers Prisma/PostgreSQL. Ne prétends jamais qu’un test ou build a réussi sans l’avoir exécuté.
