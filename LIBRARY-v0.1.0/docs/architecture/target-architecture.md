# Architecture cible LIBRARY

```text
Browser
  -> Next.js App Router (Server Components par défaut)
  -> Route Handlers / Server Actions validés
  -> services métier (validation Zod)
  -> Prisma
  -> PostgreSQL
```

## Principes

- Monolithe modulaire ; aucune API NestJS/Fastify séparée au démarrage.
- `app/` contient les routes et layouts ; `components/ui/` contient les primitives UI ; `features/` regroupera les domaines métier ; `lib/` contient les intégrations serveur partagées.
- Prisma est uniquement utilisé côté serveur. Ne jamais importer le client Prisma dans un composant client.
- Les vérifications de session et de rôle sont faites au serveur à chaque opération protégée.
- Les modèles initiaux `User` et `Session` ne représentent pas encore les entités de bibliothèque (livres, exemplaires, adhésions, emprunts). Ces modèles seront conçus après inventaire des exigences métier historiques.
