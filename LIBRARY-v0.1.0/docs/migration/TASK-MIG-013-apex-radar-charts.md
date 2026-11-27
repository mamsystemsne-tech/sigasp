# TASK-MIG-013 — Graphiques Apex Radar Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/html/src/charts.apexRadarCharts.html` | `/charts/apex-radar` | Trois panneaux radar, sous accès protégé |

## Structure et écarts

- Les trois panneaux suivent les intitulés et la grille responsive de la source Gull.
- L’accès est protégé par le layout serveur existant ; l’entrée « Graphiques radar » du menu Gestion est activée.
- Les jeux de valeurs des séries viennent du script de démonstration Gull et ne correspondent à aucun contrat API chart. Ils ne sont pas copiés.
- Le bouton « Update » historique génère des valeurs aléatoires ; il n’est pas migré comme interaction métier.
- ApexCharts, jQuery et le runtime historique ne sont pas importés. Chaque panneau présente explicitement un état sans données.

## Validation

- `npm test` : **PASS**, 51 tests, 0 échec ; la référence, les trois panneaux, l’absence de séries de démonstration et la protection serveur sont testés.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; `/charts/apex-radar` est générée en rendu serveur dynamique.
- Accès anonyme : **PASS**, redirection vers `/login?reason=unauthenticated`.
- Parcours navigateur authentifié : **PASS**, trois panneaux et entrée « Graphiques radar » visibles.
- Responsive navigateur : **PASS**, aucun débordement horizontal aux largeurs 360, 390, 768, 1024, 1440 et 1920 px.
- Le compte de test temporaire a été supprimé et le serveur local temporaire arrêté.

## Statut

`PARTIAL — structure, protection et responsive validés ; source métier indisponible, bouton Update aléatoire volontairement non migré.`
