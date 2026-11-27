# MIG-109 - retrait et effacement Toastr

## Correspondance

- Source : `TEMPLATE/gull/html/src/toastr.html`, contrôles `toast-show-remove` / `toast-remove` et `toast-show-clear` / `toast-clear`.
- Cible : `/uikits/toastr`, `apps/web/components/uikit/ToastShowcase.jsx`.

## Changement

- Le retrait sans animation supprime immédiatement une notification persistante.
- L'effacement dédié marque la notification en fermeture et joue un fondu de sortie de 180 ms avant son retrait du DOM. Le bouton d'effacement global joue ce même fondu pour chaque notification.
- Les délais de fermeture et de retrait sont nettoyés au démontage; le style de mouvement réduit garde une durée minimale via la règle CSS existante.
- Le test vérifie la présence des commandes source et les deux comportements cible.

## Validation

- Test ciblé : 1/1 PASS.
- Suite web : 174/174 PASS.
- ESLint : PASS.
- Build Next.js : PASS, 115 routes générées.
- `git diff --check` : PASS; avertissements de normalisation LF/CRLF sur des fichiers modifiés.
- Validation visuelle navigateur, clavier et responsive : PARTIAL, aucun navigateur automatisé disponible dans ce workspace.

## Fichiers

- `apps/web/components/uikit/ToastShowcase.jsx`
- `apps/web/app/globals.css`
- `apps/web/toast-html-migration.test.mjs`
- `docs/migration/route-matrix.json`
- `docs/migration/REPORT.md`
- `docs/migration/PROMPTS-NEXT.md`
