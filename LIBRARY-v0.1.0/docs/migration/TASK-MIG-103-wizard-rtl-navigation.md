# MIG-103 - navigation RTL de l’assistant à étapes

## Correspondance

- Source : `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/wizard/wizard.component.html`, l’équivalent compact et `TEMPLATE/gull/html/src/smart.wizard.html`.
- Cible : `/forms/wizard`, `apps/web/components/forms/FormWizardPage.jsx`.

## Changement

Les variantes classique et flèches de la navigation par étapes utilisent un alignement de texte logique. Le trait d’accent de la variante flèches suit le bord inline de début et se déplace du côté approprié en RTL. Les contrôles et états d’étape restent inchangés.

## Validation

- Test ciblé assistant : PASS, 2/2.
- Suite web : PASS, 174/174.
- Lint : PASS.
- Build : PASS, 115 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue visuelle/clavier navigateur : indisponible; statut `PARTIAL` jusqu’à cette revue.
