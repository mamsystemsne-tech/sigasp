# TASK-MIG-012 — Graphiques Apex linéaires Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/html/src/charts.apexLineCharts.html` | `/charts/apex-line` | Huit panneaux de graphique, sous accès protégé |

## Structure et sources

- Les titres et la grille à deux colonnes suivent les huit panneaux de la page Gull.
- L’accès est protégé par le layout serveur existant ; l’entrée Rapports du menu est activée.
- Le script Gull contient des séries de démonstration pour produits, météo, cours boursiers, réseaux sociaux et trafic. Aucun contrat API chart correspondant n’existe ; ces valeurs et son runtime ApexCharts/jQuery ne sont pas importés.
- Les panneaux signalent explicitement l’absence de série. Le dernier panneau est conservé bien que sa zone chart soit commentée dans la source.

## Validation

- `npm test` : **PASS**, 50 tests, 0 échec ; tests de référence Gull, des huit panneaux, de l’absence de séries statiques et du garde serveur inclus.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; `/charts/apex-line` est générée en rendu serveur dynamique.
- Parcours navigateur authentifié : **PASS**, huit panneaux et entrée Rapports visibles.
- Responsive navigateur : **PASS**, aucun débordement horizontal aux largeurs 360, 390, 768, 1024, 1440 et 1920 px.
- Le compte local créé pour la vérification a été supprimé ; le serveur temporaire a été arrêté.

## Statut

`PARTIAL — structure et accès protégés validés ; source métier et interactions chart restent indisponibles faute de contrat de données.`
