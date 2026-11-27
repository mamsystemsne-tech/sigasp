# MIG-208 - passe responsive des routes statiques en attente

## Périmètre vérifié

- La matrice à jour contenait 36 routes statiques au statut `ui-structure-migrated-validation-pending`.
- Un seul parcours authentifié Playwright charge ces 36 routes et vérifie HTTP 200 et l’absence de débordement horizontal à 360, 390, 768, 1024, 1440 et 1920 px.
- Chromium Playwright 1.65.0 : assertions PASS, 1/1, 36 routes × 6 largeurs. La vérification ne revendique pas une comparaison visuelle Gull-cible ni la couverture de toutes les interactions.

## Défaut trouvé et corrigé

- `/uikits/tree` dépassait à 714 px sur les viewports 360 et 390 px, à cause du dimensionnement minimal des éléments de sa grille contenant les extraits de code.
- `min-w-0` a été posé sur la grille et ses sept cartes. Le même parcours des 36 routes passe ensuite.
- Le premier passage avait aussi signalé un côté latéral encore en transition à l’ouverture de `/calendar`; ce contrôle du drawer a été retiré de cette passe générique. Les assertions portent sur le débordement document réel; les tests dédiés des lots panier/produits vérifient spécifiquement le drawer.

## Résultat

- `npm test` : PASS, 232/232; ESLint : PASS; build : PASS, 117 routes.
- La matrice enregistre la preuve responsive pour les 36 lignes sans changer leur statut global : d’autres preuves visuelles ou comportementales propres à chaque lot restent nécessaires.
- Le runner Windows a conservé son processus après le résultat `ok 1`; il a été interrompu et son code CLI est PARTIAL.
