# MIG-128 - parcours clavier des menus d’onglets

## Correspondance

- Sources : `TEMPLATE/gull/html/src/tabs.html` et `TEMPLATE/gull/html/src/bootstrap-tab.html`, déclencheurs et menus d’onglets.
- Cibles : `/uikits/tabs` et `/uikits/bootstrap-tabs`, partagés dans `apps/web/components/uikit/TabsShowcase.jsx`.
- Test et suivi : `apps/web/tabs-html-migration.test.mjs`, `docs/migration/route-matrix.json`.

## Écart et changement

- Le menu se fermait déjà avec Échap, clic extérieur et sélection, mais le focus ne partait pas dans le menu à son ouverture et ses choix n’étaient pas parcourables aux flèches.
- L’ouverture par activation place maintenant le focus sur le premier choix; Flèche bas/haut ouvre le menu respectivement au premier/dernier choix.
- Dans le menu, Flèche bas/haut boucle entre les options, Home/End rejoint la première/dernière; Échap et la sortie du focus ferment le menu.
- La sélection conserve le retour du focus au déclencheur. Les menus restent natifs et sans dépendance Bootstrap runtime.

## Validation

- Test ciblé `node --test tabs-html-migration.test.mjs` : PASS, 1/1.
- Suite `npm.cmd test` : PASS, 179/179.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Validation JSON de la matrice et `git diff --check` : PASS.
- Revue navigateur clavier et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.

## Statut

PARTIAL jusqu’aux contrôles et à la revue réelle au clavier.
