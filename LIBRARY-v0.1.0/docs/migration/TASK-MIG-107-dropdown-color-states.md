# MIG-107 - états de boutons menus colorés

## Correspondance

- Source : `TEMPLATE/gull/html/src/dropdown.html`, section `Button state dropdowns` (Primary, Secondary, Success, Info, Danger et Warning).
- Cible : `/uikits/dropdowns`, `apps/web/components/uikit/DropdownShowcase.jsx`.

## Changement

La page ajoute six déclencheurs colorés avec le même menu local et un statut qui indique le choix exécuté. Les liens factices de Gull ne sont pas repris; aucun menu ne navigue ni n’effectue d’action métier.

## Validation

- Test ciblé dropdown : PASS, 1/1.
- Suite web : PASS, 174/174.
- Lint : PASS.
- Build : PASS, 115 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue navigateur clavier/responsive : non effectuée; statut `PARTIAL` jusque-là.
