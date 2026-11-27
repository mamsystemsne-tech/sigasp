# MIG-120 - navigation clavier des arbres Gull

## Correspondance

- Sources : `TEMPLATE/gull/html/src/layout3/jsTree.html` et les variantes `layout1/jstree.html`, `layout2/jsTree.html`, `layout4/jsTree.html`.
- Cible : `/uikits/tree`, `apps/web/components/uikit/TreeShowcase.jsx`.

## Écart et changement

- Les nœuds étaient sélectionnables au clavier individuellement par Tab, mais la cible n’offrait pas de navigation entre les nœuds.
- Les touches Flèche haut/bas déplacent le focus et la sélection parmi les nœuds visibles. Début/Fin rejoignent le premier/dernier nœud visible. Un seul nœud sélectionné reste dans l’ordre Tab; chaque arbre conserve son état indépendant.
- La navigation reste bornée aux nœuds présents dans l’arbre ouvert; les sections AJAX et chargement différé restent locales sans fournisseur.

## Validation

- Test ciblé jsTree : PASS, 1/1.
- Suite web : PASS, 179/179.
- ESLint : PASS.
- Build Next.js : PASS, 116 routes.
- Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF préexistants sur les fichiers suivis).
- Revue clavier et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px encore requise.

## Statut

PARTIAL jusqu’à la revue navigateur clavier et responsive.
