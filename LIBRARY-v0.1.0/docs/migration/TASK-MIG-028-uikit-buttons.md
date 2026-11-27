# TASK-MIG-028 — Boutons Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/buttons/buttons.component.html` et `.ts` | `/uikits/buttons` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/buttons/buttons.component.html` et `.ts` | `/uikits/buttons` |

Les deux éditions concordent : huit boutons pleins, huit arrondis, sept contours (sans Light), un groupe de trois cases à cocher, trois boutons pleine largeur et les tailles petite/grande.

## Comportements migrés

- Les variantes reprennent les couleurs et familles de boutons Gull avec styles Tailwind locaux, sans runtime Bootstrap ou Angular.
- Le groupe conserve le premier choix coché au chargement et permet de basculer chaque case indépendamment.
- Les cases restent des contrôles natifs accessibles au clavier ; un contour de focus visible est fourni.
- Tous les exemples sont des contrôles de présentation sans action métier ni soumission réseau.
- La page conserve la protection serveur de la route cible.
- Les titres des variantes, les options du groupe et les libellés des couleurs sont localisés en français ; les identifiants de variantes/classes demeurent stables. La page est aussi recoupée avec `TEMPLATE/gull/html/src/buttons.html`.

## Validation

- Test ciblé comparant les sources compactes/larges et les variantes : **PASS** (`node --test apps/web/buttons-migration.test.mjs`).
- Suite web : **PASS**, 113/113 (`npm test --workspace @library/web`).
- Lint et build de production : **PASS** (`npm run lint --workspace @library/web`, `npm run build --workspace @library/web`).
- Protection de la route : **PASS**, accès anonyme redirigé en HTTP 307 vers la connexion.
- Production navigateur : **PASS** pour les décomptes 8/8/7/3/6, la case initiale précochée, le changement d’état et le focus visible du groupe.
- Responsive : **PASS**, aucune largeur de document excédentaire à 360, 390, 768, 1024, 1440 et 1920 px.
- Après localisation, test ciblé avec les références Angular large/compact et le HTML Gull : **PASS**.
- Validation globale après ce lot : suite web **PASS**, 130/130 ; lint **PASS** ; build de production **PASS**.
- Responsive navigateur authentifié après localisation : **PASS** aux six largeurs, sans débordement ; case à cocher activée par clic et clavier : **PASS**.
- La migration ne revendique pas une validation de parité pixel-perfect.

## Statut

`MIGRATED — parité structurelle, protection, responsive authentifié et commandes de démonstration vérifiés ; aucune action métier n’est revendiquée.`
