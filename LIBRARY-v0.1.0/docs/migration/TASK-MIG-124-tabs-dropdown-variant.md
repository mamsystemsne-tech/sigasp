# MIG-124 - menu déroulant des onglets Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/tabs.html`, « Tab With Dropdown » et ses choix `@fat` / `@mdo`.
- Cible : `/uikits/tabs`, `apps/web/components/uikit/TabsShowcase.jsx`.

## Écart et changement

- La cible rendait « Favoris » et « Archives » comme des onglets de premier niveau; Gull les place dans un menu déroulant.
- Ces deux choix restent derrière un déclencheur « Menu » dédié. Les onglets de premier niveau demeurent séparés et leur navigation fléchée/Home/End reste bornée à ces onglets.
- Choisir une action ferme le menu en restaurant le focus au déclencheur et annonce cette action dans un statut accessible. Le panneau reste associé à l’onglet sélectionné. Échap et clic extérieur ferment aussi le menu.
- Le contenu reste neutre et local; aucune donnée d’exemple métier n’est recopiée.

## Validation

- Test ciblé : PASS, 1/1.
- Suite web : PASS, 179/179.
- ESLint : PASS.
- Build Next.js : PASS, 116 routes.
- Matrice JSON et `git diff --check` : PASS.
- Revue navigateur clavier et responsive requise; l’URL de l’onglet Chrome n’a pas pu être déterminée par l’outil de contrôle UI lors de ce tour.

## Statut

PARTIAL jusqu’aux contrôles et revue navigateur.
