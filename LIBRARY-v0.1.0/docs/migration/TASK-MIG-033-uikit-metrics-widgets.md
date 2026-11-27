# TASK-MIG-033 — Cartes métriques et widgets Gull vers LIBRARY

## Correspondance des routes

| Sources Gull large et compacte | Route LIBRARY |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/card-metrics/card-metrics.component.html` et `.ts`; sources compactes équivalentes | `/uikits/cards-metrics` |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/card-widgets/card-widgets.component.html` et `.ts`; sources compactes équivalentes | `/uikits/cards-widget` |

Les templates et configurations des deux paires sont identiques. Les métriques décrivent cinq familles et 18 cartes. Les widgets composent six surfaces : stats réseau, liste produits, utilisateurs, ventes semaine/mois, résumé tabulaire et répartition.

## Migration

- Les familles et densités Gull sont conservées et adaptées aux breakpoints mobiles.
- Statuts serveur, nombres, pourcentages, séries ECharts, ventes, inventaire et données de profils fictifs sont remplacés par des états inconnus, tirets et zones « No data connected ».
- Le widget produits, la liste des utilisateurs et le résumé mensuel affichent de vrais états vides ; aucune ligne de produit, personne ou résumé fictif n’est rendue.
- Les fichiers image produits historiques restent conservés comme références d’assets et sont comparés octet par octet aux sources des deux éditions, mais ne sont pas rendus sans catalogue connecté.
- Aucun lien social, bouton de suivi, endpoint ou persistance n’est simulé.
- Le texte accessible qui décrit les valeurs indisponibles est également localisé en français.
- Les routes restent protégées par le layout serveur et n’importent aucun code runtime depuis `TEMPLATE/`.
- Les labels, titres, textes d’état, descriptions accessibles et en-têtes de tableaux des deux écrans sont localisés en français ; les valeurs métier restent indisponibles tant qu’aucune source réelle n’est branchée.

## Validation

- Tests de source, données neutres, asset-parity et protection : **PASS** sur les deux lots.
- Tests UI-kit ciblés : **PASS**, réunis avec les autres tests des cartes/widgets/loaders dans le rapport courant.
- Régression MIG-033 : **PASS** — aucun élément produit/utilisateur/résumé de démonstration ; états vides rendus à la place et texte accessible des valeurs indisponibles en français.
- Après localisation : tests ciblés cartes métriques et widgets — **PASS**, 4/4 ; lint web — **PASS**.
- Après suppression des enregistrements factices : suite web `npm --workspace @library/web test` — **PASS**, 130/130 ; lint — **PASS** ; build de production — **PASS**.
- Validation visuelle authentifiée : **PASS** — cartes métriques et widgets contrôlés aux largeurs 360, 390, 768, 1024, 1440 et 1920 px sans débordement horizontal ; captures mobiles et bureau examinées. Aucune image produit n’est rendue sans catalogue.
- **PARTIAL** : les sources de données métier ne sont pas définies ; aucun chiffre n’est présenté comme réel.

## Statut

`PARTIAL — deux écrans Gull localisés et migrés ; responsive et rendu visuel vérifiés en session authentifiée aux six largeurs. Les états vides restent nécessaires tant que les sources métier réelles ne sont pas définies.`
