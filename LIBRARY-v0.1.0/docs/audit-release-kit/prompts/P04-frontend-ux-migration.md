# P04 — Audit frontend, parcours, accessibilité et fidélité Gull

**Agent :** A4  
**Mode :** audit en lecture seule.

Compare les routes LIBRARY avec les sources Gull attendues et les manifests. Pour chaque écran métier, vérifie structure, contenu, interactions, états, appels API, responsive et accessibilité.

Viewport minimum : 360, 390, 768, 1024, 1440 et 1920 px. Vérifie clavier, focus, labels, noms accessibles, contraste, erreurs, dialogs, tableaux et navigation.

Fournis pour chaque route :
- route source et route cible ;
- composants et assets ;
- parcours et interactions testés ;
- états loading/empty/error/success/denied ;
- écarts visuels et comportementaux ;
- problèmes responsive/a11y ;
- capture anonymisée si possible ;
- statut `PASS/PARTIAL/FAIL/BLOCKED`.

Ne transforme pas plusieurs routes distinctes en page générique. Ne modifie TEMPLATE.

**Livrable :** `04-frontend-ux-migration.md` et matrice des routes.
