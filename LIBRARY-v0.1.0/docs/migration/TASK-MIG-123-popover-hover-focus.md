# MIG-123 - coexistence du survol et du focus des popovers

## Correspondance

- Sources : éditions Angular Gull grand et compact, `popover.component.html`.
- Cible : `/uikits/popover`, `apps/web/components/uikit/PopoverPage.jsx`.

## Écart et changement

- Le popover « survol ou focus » se fermait quand l’un des deux états finissait, même si l’autre était toujours actif.
- La cible suit séparément survol et focus; le panneau reste ouvert tant que l’un reste actif et se ferme lorsque les deux cessent.
- Les placements, fermetures manuelles, Échap et fermeture extérieure ne changent pas.

## Validation

- Test ciblé popover : PASS, 1/1.
- Suite web : PASS, 179/179.
- ESLint : PASS.
- Build Next.js : PASS, 116 routes.
- Matrice JSON et `git diff --check` : PASS.
- Vérification navigateur de la transition survol ↔ focus et revue responsive restent en attente; l’outil n’a pas pu identifier l’URL Chrome de façon sûre dans cette session.

## Statut

PARTIAL jusqu’à la revue navigateur.
