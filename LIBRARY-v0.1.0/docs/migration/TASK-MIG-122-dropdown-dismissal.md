# MIG-122 - fermeture clavier et extérieure des menus Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/dropdown.html`, variantes de menus et boutons `data-toggle="dropdown"`.
- Cible : `/uikits/dropdowns`, `apps/web/components/uikit/DropdownShowcase.jsx`.

## Écart et changement

- Les déclencheurs `<details>` s’ouvraient nativement, mais restaient ouverts après Échap ou un clic extérieur.
- Les menus se ferment maintenant au clic extérieur et à Échap. Échap rend le focus au déclencheur; le choix d’une option ferme le menu et rend aussi le focus au déclencheur. Les actions restent locales.
- La logique commune couvre les variantes de placement, icône, bouton partagé et couleurs.

## Validation

- Test ciblé dropdown : PASS, 1/1.
- Suite web : PASS, 179/179.
- ESLint : PASS.
- Build Next.js : PASS, 116 routes.
- Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF sur fichiers suivis).
- Revue navigateur clavier et responsive encore requise.

## Statut

PARTIAL jusqu’à la revue navigateur.
