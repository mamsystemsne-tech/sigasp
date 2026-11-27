# TASK-MIG-034 — Loaders Gull vers LIBRARY

## Correspondance

| Sources Gull large et compacte | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/loaders/loaders.component.html` | `/uikits/loaders` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/loaders/loaders.component.html` | `/uikits/loaders` |

Les templates sont identiques et définissent quatre styles (glow, anneau rotatif, spinner-bubble et loader-bubble) en huit variantes de couleur.

## Migration

- Le prototype à trois indicateurs circulaires MUI est remplacé par les 32 exemples visuels Gull.
- Les animations sont définies localement sans dépendance runtime Gull. En mode `prefers-reduced-motion`, elles sont arrêtées.
- Les loaders restent décoratifs, sont masqués aux technologies d’assistance et accompagnés d’un texte indiquant qu’aucune tâche n’est en cours. Les noms des couleurs restent visibles.
- Les titres de familles, couleurs et l’explication sont localisés en français ; les identifiants CSS Gull demeurent inchangés pour préserver les variantes visuelles.
- La route conserve sa protection serveur et ne requiert aucune donnée métier.

## Validation

- Parité templates et couverture des 32 variantes — tests dédiés : **PASS**, 3/3.
- Après localisation : `node --test loaders-migration.test.mjs` — **PASS**, 3/3 ; lint web — **PASS**.
- `npm test --workspace @library/web` : **PASS**, 127/127.
- `npm run lint --workspace @library/web` et `npm run build --workspace @library/web` : **PASS**.
- Validation visuelle authentifiée : **PASS** — aperçu contrôlé aux largeurs 360 et 1920 px ; les largeurs 390, 768, 1024 et 1440 px ont également été mesurées sans débordement horizontal.

## Statut

`PASS — variantes Gull et reduced-motion validés, textes localisés, affichage contrôlé en navigateur authentifié sur six largeurs sans débordement. Parité pixel-perfect non revendiquée.`
