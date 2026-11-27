# MIG-080 — variantes de shell pour la page vide

## Correspondance

- Sources : `TEMPLATE/gull/html/src/blank.html` (shell latéral large) et `TEMPLATE/gull/html/src/blank.sidebar.compact.html` (shell latéral compact).
- Cible commune : `/uikits/blank`, `apps/web/app/(protected)/uikits/blank/page.js` et `apps/web/components/uikit/BlankPage.jsx`.
- Les deux sources affichent le même écran « Blank Page » et une zone de contenu vide. Elles ne justifient donc pas deux routes cible. Le shell de l’application demeure géré par `AppShell`.
- `blank-rtl.html` est migre comme commutateur de direction du shell dans MIG-088. La feuille Bootstrap RTL est desactivee dans la source et la cible ne revendique pas sa parite de style.

## Résultat et limites

- Les deux fichiers source sont inscrits dans `source_reference` de la route `/uikits/blank` pour la traçabilité.
- Aucun écran métier ni donnée fictive n’est ajouté.
- La parité visuelle des shells n’est pas établie par ce rattachement. La direction RTL et la barre horizontale restent non migrées et attendent une décision/validation de shell.

## Validation

- Suite web (`npm.cmd test`) : PASS, 167/167.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 113 routes générées.
- `git diff --check` : PASS; Git signale seulement les conversions LF→CRLF attendues sur des fichiers modifiés.
- Revue visuelle responsive des shells : en attente.

## Statut

PARTIAL : les références de contenu large et compact sont attribuées et les contrôles automatisés passent ; la validation visuelle responsive du shell partagé reste à faire.
