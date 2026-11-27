# MIG-056 — échelles de couleurs Gull

## Source et cible

- Source HTML complémentaire : `TEMPLATE/gull/html/src/colors-example.html` (titre `Colors`, dix familles de couleurs, neuf niveaux par famille).
- Source déjà migrée : `TEMPLATE/gull/html/src/b4.colors.html` (couleurs sémantiques, texte et fonds).
- Cible : `/uikits/colors`, rendue par `apps/web/app/(protected)/uikits/colors/page.js` et `apps/web/components/uikit/BootstrapReferencePage.jsx`.
- L’audit des autres `colors-example.html` sous les layouts Gull n’a montré que la même démonstration de palette dans un shell différent ; la route cible fournit déjà le shell protégé.

## Changements

- Ajout des dix familles Violet, Jaune, Indigo, Rouge, Rose, Orange, Vert, Sarcelle, Cyan et Gris avec les niveaux 100 à 900.
- Conservation des six échantillons sémantiques `b4.colors.html` sur la même page ; aucune route distincte n’est nécessaire.
- Ajout d’une référence source complémentaire dans la matrice et d’une assertion de traçabilité HTML.
- Les nuances reprennent les valeurs hexadécimales des classes de palette du CSS Gull ; ce sont des échantillons statiques, sans données métier ni interaction.

## Validation

- Test ciblé `node --test apps/web/html-reference-traceability.test.mjs apps/web/bootstrap-reference-migration.test.mjs` : PASS, 2/2.
- Suite web `npm.cmd test` : PASS, 152/152.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS ; Next.js 16.4.2 compile et génère `/uikits/colors` parmi 101 pages.
- `git diff --check` sur les fichiers du lot : PASS, avertissements LF/CRLF uniquement.
- Audit statique : grilles configurées en 1, 2 puis 3 colonnes, avec niveaux 3/5 colonnes selon breakpoint ; les libellés restent séparés des aplats.
- Contrôle visuel navigateur et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Écarts

- La vérification pixel-perfect et l’inspection navigateur restent ouvertes ; conserver `PARTIAL` jusqu’à leur réalisation.
