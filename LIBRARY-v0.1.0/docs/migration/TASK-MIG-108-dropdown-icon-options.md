# MIG-108 - options iconifiées des menus Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/dropdown.html`, groupe `Dropdown-menu-with-icons-row` (cloche, téléchargement et sac).
- Cible : `/uikits/dropdowns`, `apps/web/components/uikit/DropdownShowcase.jsx`.

## Changement

Un panneau distinct reproduit les trois options avec icônes Lucide équivalentes. Les icônes sont décoratives pour l’accessibilité; le libellé texte reste présent. Les commandes mettent à jour le statut local et ferment le menu, sans navigation ni effet métier.

## Validation

- Test ciblé dropdown : PASS, 1/1.
- Suite web : PASS, 174/174.
- Lint : PASS.
- Build : PASS, 115 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue navigateur clavier/responsive : non effectuée; statut `PARTIAL` jusque-là.
