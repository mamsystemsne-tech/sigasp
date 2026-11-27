# MIG-130 - sémantique ARIA entre onglets et menus

## Correspondance

- Sources : `TEMPLATE/gull/html/src/tabs.html` et `TEMPLATE/gull/html/src/bootstrap-tab.html`, liens d’action à l’intérieur des menus.
- Cibles : `/uikits/tabs` et `/uikits/bootstrap-tabs`, `apps/web/components/uikit/TabsShowcase.jsx`.
- Test et suivi : `apps/web/tabs-html-migration.test.mjs`, `docs/migration/route-matrix.json`.

## Écart et changement

- Les choix de menu étaient traités comme des panneaux d’onglets supplémentaires. Après leur sélection, tous les onglets perdaient `aria-selected`, et le panneau n’était plus associé à l’onglet sélectionné.
- Les choix restent maintenant des actions de menu : le panneau conserve le tab actif et sa relation ARIA, tandis qu’un statut séparé annonce l’action choisie.
- Changer d’onglet efface ce statut. Le menu conserve fermeture, retour du focus, parcours clavier et sélection protégée des tabs désactivés.

## Validation

- Test ciblé `node --test tabs-html-migration.test.mjs` : PASS, 1/1.
- Suite `npm.cmd test` : PASS, 179/179.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Validation JSON de la matrice et `git diff --check` : PASS.
- Revue navigateur clavier et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.

## Statut

PARTIAL jusqu’aux contrôles et à la revue clavier réelle.
