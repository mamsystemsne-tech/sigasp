# TASK-MIG-036 — Tables de données Gull vers LIBRARY

## Correspondance

| Source Gull | Route LIBRARY | État |
|---|---|---|
| `TEMPLATE/gull/html/src/datatables.html` | `/tables` | Référence HTML DataTables ; aucun écran racine Angular dédié dans le routage Angular |
| `TEMPLATE/apps/web/app/tables/page.jsx` | `/tables` | Prototype historique complémentaire ; commandes et lignes de démonstration vérifiées puis neutralisées |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/data-tables/fullscreen-table/fullscreen-table.component.html` et `.ts` | `/tables/full` | Quatre colonnes Gull et zone à hauteur d’écran, lignes vides sans source métier |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/data-tables/fullscreen-table/fullscreen-table.component.html` et `.ts` | `/tables/full` | Paire compacte ; HTML/TS identiques aux sources larges |
| `TEMPLATE/apps/web/app/tables/full/page.jsx` | `/tables/full` | Prototype historique complémentaire |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/data-tables/filter-table/filter-table.component.html` et `.ts` | `/tables/filter` | Recherche et mêmes quatre colonnes |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/data-tables/filter-table/filter-table.component.html` et `.ts` | `/tables/filter` | Paire compacte ; HTML/TS identiques aux sources larges |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/shared/services/product.service.ts` | `/tables/filter` | Source de données Gull `api/products`, non connectée dans LIBRARY |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/data-tables/paging-table/paging-table.component.html` et `.ts` | `/tables/paging` | Quatre colonnes, pagination 10 lignes et zone à hauteur d’écran |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/data-tables/paging-table/paging-table.component.html` et `.ts` | `/tables/paging` | Paire compacte ; HTML/TS identiques aux sources larges |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/data-tables/list-pagination/list-pagination.component.html` et `.ts` | `/tables/list` | Liste/grille de produits et pagination à 8 éléments |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/data-tables/list-pagination/list-pagination.component.html` et `.ts` | `/tables/list` | Paire compacte ; HTML/TS identiques aux sources larges |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/shared/services/data-layer.service.ts` et `shared/inmemory-db/products.ts` | `/tables/list` | Source de produits Gull de démonstration ; non reprise en runtime |

## Structure et écarts

- La page pleine hauteur reprend les colonnes Gull Thumbnail, Title, Category et Description, la hauteur contrainte et le défilement dans la table.
- Le service Angular demande les produits à `api/products`, mais le contrat de données métier n’est pas établi dans LIBRARY. Aucune ligne de produits fictifs n’est affichée ; l’état vide indique la dépendance à une source réelle.
- Le bouton de plein écran reste local. La route est protégée par le layout serveur.
- `/tables/filter` reprend le titre, le champ Search Products et les quatre colonnes. La recherche reste désactivée car le service Gull lit une API de produits sans contrat ni source métier disponible dans LIBRARY.
- `/tables/paging` reprend les quatre colonnes, la hauteur défilante et la limite de 10 lignes par page. Les commandes restent inactives en l’absence de données réelles.
- `/tables/list` reprend la bascule grille/liste et son état actif accessible, ainsi qu’un état vide avec pagination de 8 éléments explicitement indisponible. La sélection globale et les actions destructives Gull sont inactives/omises sans lignes réelles ; aucun produit du `inmemory-db` n’est importé.
- Les données de `/tables/filter`, `/tables/paging` et `/tables/list` dépendent d’une source métier non connectée.
- `/tables` reprend l’en-tête du prototype DataTables et les colonnes affichées, mais retire les six commandes/clients/montants inventés du prototype. La recherche et l’export sont désactivés tant qu’aucune source métier n’est connectée ; le contenu HTML Gull décrit le plugin DataTables sans fournir une source réelle pour cette route.

## Validation

- Parité HTML/TS Angular compact/large et présence des colonnes, contrôles et tailles de page Gull : **PASS** par test ; référence HTML de `/tables` contrôlée.
- Validation navigateur authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px pour `/tables`, `/tables/filter`, `/tables/full`, `/tables/list` et `/tables/paging` : **PASS**, aucun débordement horizontal ; captures mobile et bureau examinées.
- Interactions : recherche/export et commandes sans données restent désactivés ; bascule grille/liste et plein écran fonctionnent ; état vide sans enregistrements factices : **PASS**.
- Le contrôle du plein écran a révélé que l’en-tête global recouvrait le bouton de sortie ; le niveau d’empilement a été corrigé et l’entrée/sortie testée en navigateur.
- `npm test` : **PASS**, suite complète 130/130.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS**.

## Statut

`PARTIAL — structure, responsive authentifié et interactions locales validés ; recherche, export et pagination attendent une source métier réelle.`