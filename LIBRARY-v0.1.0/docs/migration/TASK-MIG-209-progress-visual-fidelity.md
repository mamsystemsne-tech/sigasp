# MIG-209 — fidélité visuelle des barres de progression

## Correspondance

- Source Gull principale : `TEMPLATE/gull/html/src/progressbar.html`.
- Quatre autres éditions : `layout1/progressbar.html`, `layout2/progressbar.html`, `layout3/progressbar.html` et `layout4/progressbar.html`.
- Route cible : `/uikits/progress`.

## Écarts corrigés

- La variante simple suit maintenant les valeurs source `0, 25, 50, 75, 100` sans texte à l’intérieur; la variante étiquetée commence à 25 et affiche le texte.
- Les barres sémantiques conservent les variantes étiquetées et non étiquetées distinctes.
- La galerie segmentée contient les cinq groupes source, dont le groupe final rayé.
- Les descriptions des exemples sont présentées en français. Les exemples de largeur reprennent les rayures animées de Gull.
- Une barre de valeur zéro ne reçoit aucun remplissage ni padding visible.

## Validation

- Structure comparée sur les cinq HTML Gull : 49 éléments progressbar par édition.
- Test ciblé : 7/7 PASS; suite web : 232/232 PASS; ESLint : PASS.
- Build production : PASS, 117 routes.
- Playwright authentifié : passe des 34 routes actuellement en attente, HTTP 200 et sans overflow aux six largeurs (360, 390, 768, 1024, 1440, 1920); assertions Progress confirment 49 barres côté source et cible, barre zéro vide, texte des variantes étiquetées et cinq groupes segmentés.
- Captures source/cible examinées à 360 et 1440 px; les variations affichées correspondent aux groupes et valeurs Gull. Le runner Windows reste PARTIAL car il ne termine pas après `ok 1`; il a été interrompu après vérification.

## Limite

- La revue visuelle compare le contenu de la page principale. Les quatre shells complets des éditions Gull ne font pas partie de cette capture; ils sont suivis par les lots de migration de layout.
