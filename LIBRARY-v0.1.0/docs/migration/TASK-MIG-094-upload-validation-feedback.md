# MIG-094 - limites et retours de selection de fichiers

## Correspondance

- Source : `TEMPLATE/gull/html/src/upload.html` et `TEMPLATE/gull/html/src/assets/js/dropzone.script.js`.
- Cible : `/uikits/upload`, `apps/web/components/uikit/UploadShowcase.jsx`.

## Ecarts corriges

- La configuration Gull du depot multiple limite les fichiers a 1 Mo; la variante cible n'appliquait pas cette limite. `maxSizeMb={1}` est maintenant reliee au panneau correspondant.
- Le depot unique indique explicitement `maxFiles={1}`.
- Un fichier invalide n'efface plus une selection unique precedente. Les fichiers refuses et acceptes dans une meme action sont tous annonces; le depassement de nombre est rapporte.
- Toute la selection et les apercus demeurent dans le navigateur. Aucun transfert serveur n'est simule.

## Validation

- `node --test upload-html-migration.test.mjs`: PASS, 1/1; suite web (`npm.cmd test`): PASS, 174/174.
- Lint (`npm.cmd run lint`): PASS; build (`npm.cmd run build`): PASS, 115 routes.
- Matrice JSON et preuve `/uikits/upload`: PASS; `git diff --check`: PASS, avertissement Git LF/CRLF sur la matrice.
- Revue clavier, depot pointeur, Object URLs et responsive : encore requise en navigateur.

## Statut

PARTIAL en attendant les validations automatiques et la revue navigateur.
