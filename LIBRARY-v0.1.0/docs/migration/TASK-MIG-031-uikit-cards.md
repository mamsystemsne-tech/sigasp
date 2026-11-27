# TASK-MIG-031 — Cartes Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/cards/cards.component.html` et `.ts` | `/uikits/cards` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/cards/cards.component.html` et `.ts` | `/uikits/cards` |
| `TEMPLATE/gull/html/src/cards.html` (référence HTML) | `/uikits/cards` |

Les fichiers HTML des deux éditions sont identiques. La page contient quatre cartes à icône de fond, trois cartes icône, trois cartes grande icône, les onglets Simple/Fancy/Disabled, une carte profil, une carte avec en-tête, des cartes image overlay, image-corps et image-liste.

## Comportements migrés

- La route ne présente plus les trois KPI inventés de l’ancien écran prototype. Les emplacements métriques utilisent un tiret et annoncent qu’aucune donnée n’est connectée.
- Les exemples image réutilisent uniquement les assets Gull déjà migrés dans `apps/web/public/gull-assets/images/`.
- Le profil historique et ses appels sociaux sont remplacés par un aperçu neutre, sans personne, lien vide ou commande inerte.
- Les onglets Simple/Fancy sont commutables au clavier ; l’onglet Disabled demeure désactivé conformément à Gull.
- Les intitulés et éléments des cartes de démonstration restent non transactionnels, sans API ni persistance.
- Les titres, descriptions, états vides et libellés d’onglets visibles sont localisés en français ; les identifiants internes Simple/Fancy/Disabled restent stables pour les interactions et les tests.

## Validation

- Parité structurelle entre sources, variantes et absence de données personnelles/métriques fictives vérifiées par tests ciblés ; la référence HTML `TEMPLATE/gull/html/src/cards.html` est aussi tracée.
- Test ciblé : **PASS**, 3/3 (`node --test cards-migration.test.mjs ui-kit-migration.test.mjs`). Suite web : **PASS**, 134/134 (`npm.cmd test`). Lint et build : **PASS** (`npm.cmd run lint`, `npm.cmd run build`). `git diff --check` : **PASS** (avertissements de conversion LF/CRLF déjà présents sur plusieurs fichiers).
- Lint et build : **PASS** (`npm run lint --workspace @library/web`, `npm run build --workspace @library/web`).
- Contrôle de production : **PASS**, accès anonyme redirigé en HTTP 307 vers la connexion.
- Validation navigateur authentifiée : **PASS** — navigation clavier `End` vers Fancy, onglet Disabled inactif, trois images chargées et affichage contrôlé aux six largeurs sans débordement ; captures mobile et bureau examinées.
- Aucun écart pixel-perfect n’est revendiqué.

## Statut

`PARTIAL — parité, onglets, images, absence de données inventées et libellés français passent les contrôles automatisés. La vérification visuelle responsive après localisation reste ouverte. Aucun pixel-perfect n’est revendiqué.`
