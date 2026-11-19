# ADR-0001 — Monolithe modulaire

Statut : accepté. NestJS est l'API centrale. Les huit domaines sont des modules isolés dans un même déploiement pour réduire la complexité opérationnelle initiale. Extraction en services séparés uniquement après mesure de charge et définition de contrats stables.
