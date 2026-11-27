# MIG-104 - addon utilisateur en formulaire RTL

## Correspondance

- Source : `TEMPLATE/gull/html/src/form.validation.html`, groupes `input-group-prepend` du champ Username.
- Cible : `/forms/validation`, `apps/web/components/forms/FormValidationPage.jsx`.

## Changement

L’addon `@` reste au début logique du champ. Son arrondi et sa bordure de séparation utilisent les bords inline, et le champ lui-même supprime l’arrondi de début. En RTL, l’ensemble se place du côté droit sans changer le comportement de validation.

## Validation

- Test ciblé formulaire : PASS, 2/2.
- Suite web : PASS, 174/174.
- Lint : PASS.
- Build : PASS, 115 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue navigateur visuelle/clavier : indisponible; statut `PARTIAL` jusqu’à cette revue.
