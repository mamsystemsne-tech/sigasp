# ADR-0002 — JavaScript uniquement

Statut : accepté. Backend CommonJS `.js`; aucun `.ts/.tsx`. Les métadonnées NestJS sont appliquées par les fonctions de décorateur JS (`Module()`, `Controller()`, `Inject()`). Validation d'entrée par schémas runtime. Le frontend JSX éventuel reste distinct du backend.
