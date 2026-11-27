# MIG-110 - délai réel des infobulles Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/tooltip.html`, option `data-delay="1000"`.
- Cible : `/uikits/tooltips`, `apps/web/components/uikit/TooltipShowcase.jsx`.

## Changement

- La variante dédiée attend 1 000 ms avant d’afficher l’aide au survol ou au focus.
- Un départ du pointeur, une perte de focus ou Échap annule le délai et ferme l’info-bulle.
- Le texte reste rendu comme texte simple; la variante HTML de Gull n’injecte pas de balisage arbitraire.
- Le délai en attente est nettoyé au démontage du composant.

## Validation

- Test ciblé : 1/1 PASS.
- Suite web : 174/174 PASS.
- ESLint : PASS.
- Build Next.js : PASS, 115 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue visuelle clavier et responsive : PARTIAL, pas de navigateur exécuté dans ce lot.

## Fichiers

- `apps/web/components/uikit/TooltipShowcase.jsx`
- `apps/web/tooltip-html-migration.test.mjs`
- `docs/migration/route-matrix.json`
- `docs/migration/REPORT.md`
- `docs/migration/PROMPTS-NEXT.md`
