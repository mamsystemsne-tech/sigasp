# MIG-106 - variantes de boutons menus Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/dropdown.html`, groupes split-button et single-icon-button.
- Cible : `/uikits/dropdowns`, `apps/web/components/uikit/DropdownShowcase.jsx`.

## Changement

Deux panneaux distincts complètent les variantes de placement : un bouton partagé sépare l’action principale locale du déclencheur de menu, et un déclencheur icône ouvre un menu sans texte visible. Le déclencheur garde un nom accessible. Les actions de menu ne naviguent pas et l’action principale actualise seulement le statut local.

## Validation

- Test ciblé dropdown : PASS, 1/1.
- Suite web : PASS, 174/174.
- Lint : PASS.
- Build : PASS, 115 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue navigateur clavier/responsive : non effectuée; statut `PARTIAL` jusque-là.
