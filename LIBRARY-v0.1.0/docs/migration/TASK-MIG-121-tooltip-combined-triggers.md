# MIG-121 - combinaison des déclencheurs d’info-bulle

## Correspondance

- Source : `TEMPLATE/gull/html/src/tooltip.html`, déclencheurs `hover`, `focus` et leurs combinaisons.
- Cible : `/uikits/tooltips`, `apps/web/components/uikit/TooltipShowcase.jsx`.

## Écart et changement

- L’exemple « survol ou focus » fermait l’info-bulle dès que l’un des deux états finissait, même si l’autre était toujours actif.
- La cible suit maintenant séparément le survol et le focus. Avec le déclencheur combiné, l’aide reste ouverte tant que le pointeur ou le focus reste sur le bouton; elle se ferme lorsque les deux sont absents.
- Les déclencheurs simples, l’annulation du délai, la fermeture par Échap et le rendu texte seul sont conservés.

## Validation

- Test ciblé tooltip : PASS, 1/1.
- Suite web : PASS, 179/179.
- ESLint : PASS.
- Build Next.js : PASS, 116 routes.
- Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF sur des fichiers déjà suivis).
- Revue navigateur clavier et responsive encore requise.

## Statut

PARTIAL jusqu’à la validation navigateur.
