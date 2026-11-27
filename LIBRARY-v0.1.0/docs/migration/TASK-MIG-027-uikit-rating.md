# TASK-MIG-027 — Rating Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/rating/rating.component.html` et `.ts` | `/uikits/rating` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/rating/rating.component.html` et `.ts` | `/uikits/rating` |

Les deux éditions ont les mêmes trois démonstrations : notation sélectionnable sur 10, cœurs décimaux en lecture seule avec préréglages 1,35 et 4,72, puis sept variantes de couleur/taille partageant la note 4,4 sur 5.

## Comportements migrés

- La notation principale commence à 8/10 et accepte les clics, les flèches, Home et End.
- Les cœurs commencent à 3/5 et représentent les fractions des préréglages sans écrire ni transmettre de données.
- Les sept notes par étoiles partagent un seul état React, commencé à 4,4 ; les remplissages fractionnaires sont rendus et les changements d’une variante actualisent les autres.
- Les groupes exposent leur rôle radio, leur sélection et leur valeur ; les sorties sont annoncées et les contrôles ont un focus visible.
- Les notes restent locales à la page ; aucune persistance ni API n’est ajoutée.
- Les titres, annonces accessibles, noms de couleur et valeurs décimales visibles suivent le français (virgule décimale avec `fr-FR`).

## Validation

- Tests ciblés comparant les deux sources, les valeurs initiales, préréglages et sept variantes : **PASS**, 6/6 (`node --test apps/web/ui-kit-badges-modals-rating.test.mjs`).
- Suite web : **PASS**, 111/111 (`npm test --workspace @library/web`).
- Lint et build de production : **PASS** (`npm run lint --workspace @library/web`, `npm run build --workspace @library/web`).
- Protection de la route en production : **PASS**, accès anonyme redirigé en HTTP 307 vers la connexion.
- Navigateur sur la version de production : **PASS** pour les huit groupes, la note initiale 8, les changements 10 → 9 par flèche gauche et Home → 1, les deux préréglages de cœurs et la mise à jour des sept groupes depuis une même sélection.
- Responsive : **PASS**, aucune largeur de document excédentaire à 360, 390, 768, 1024, 1440 et 1920 px.
- Interactions navigateur authentifié : sélection par clic, navigation par flèche, préréglage décimal et mise à jour des sept groupes confirmés : **PASS**.

## Statut

`PARTIAL — test ciblé 7/7, suite 134/134, lint et build PASS pour les libellés français et le format décimal ; la validation responsive visuelle après localisation reste à rejouer.`
