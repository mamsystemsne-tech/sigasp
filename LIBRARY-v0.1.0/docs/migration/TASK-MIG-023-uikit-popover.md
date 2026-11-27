# TASK-MIG-023 — Popovers Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/popover/popover.component.html` | `/uikits/popover` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/popover/popover.component.html` | `/uikits/popover` |

Les deux éditions Angular exposent les mêmes quatre placements, le même contenu riche, le déclenchement au survol et les commandes manuelles. Leur composant TypeScript ne contient pas de logique métier additionnelle.

## Comportements migrés

- Quatre popovers avec placements haut, droite, bas et gauche.
- Contenu JSX local enrichi, rendu sans HTML non fiable.
- Déclenchement au clic ainsi qu’au survol/focus clavier.
- Ouverture et fermeture manuelles, bouton de fermeture libellé et fermeture globale avec Escape.
- Fermeture des exemples non manuels au clic extérieur.
- Attributs `aria-expanded` et `aria-controls`, focus visible et repliement responsive des placements latéraux sur petit écran.
- Route conservée derrière le layout serveur protégé ; aucune donnée métier n’est introduite.
- Les titres, placements, descriptions et commandes sont localisés en français ; les identifiants des placements et les déclencheurs restent inchangés.

## Validation

- Tests structurels comparant les deux templates Angular aux placements/contenus de la cible et vérifiant les déclencheurs, l’Escape, la protection et le repli responsive : **PASS**, 9/9 (`node --test apps/web/ui-kit-remaining-pages.test.mjs`).
- Lint de l’application : **PASS** (`npm run lint --workspace @library/web`).
- Build Next.js production : **PASS** (`npm run build --workspace @library/web`).
- Le serveur a renvoyé une redirection HTTP 307 vers la connexion pour une requête sans session ; la page a aussi été vérifiée dans le navigateur avec la session partagée.
- Production navigateur : ouverture des quatre placements, contenu riche, ouverture/fermeture manuelle, Escape et événements hover/focus simulés dans le DOM vérifiés. Les panneaux ouverts ont été mesurés à 360, 390, 768, 1024, 1440 et 1920 px (24 mesures) sans débordement horizontal.
- Reprise authentifiée avec actions navigateur : clic de placement, Escape, survol avec ouverture/fermeture et ouverture/fermeture manuelle : **PASS**.
- Après la reprise de localisation : test ciblé 10/10, suite web 134/134, lint et build **PASS** ; validation visuelle responsive à rejouer pour les nouveaux libellés.

## Statut

`PARTIAL — placements, clic, survol, fermeture Escape, commande manuelle et responsive antérieurs restent validés ; test de localisation ciblé 10/10 PASS. Revue responsive visuelle après localisation à refaire.`
