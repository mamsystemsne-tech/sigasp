# MIG-078 — éditeurs de texte enrichi

## Correspondance

- Source : `TEMPLATE/gull/html/src/editor.html` et `TEMPLATE/gull/html/src/assets/js/quill.script.js`.
- Cible : `/editor`, page protégée `apps/web/app/(protected)/editor/page.js` et composant `apps/web/components/editor/RichTextEditorsPage.jsx`.
- Les trois variantes source (Snow, Bubble, Full) restent trois variantes sur le même écran.

## Comportement et écarts

- Zones éditables vides ; le contenu pédagogique, le code d’exemple et l’iframe vidéo Gull ne sont pas chargés par défaut.
- Mise en forme locale par commandes navigateur, sans runtime Quill ni nouvelle dépendance.
- Le collage n’accepte que du texte brut. Images, vidéo, formules, liens externes, téléversement, persistance et envoi sont désactivés.
- Le contenu n’est ni soumis ni enregistré ; aucune API de document n’existe dans le contrat actuel.

## Validation

- Tests ciblés (`node --test editor-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 166/166.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 113 routes générées.
- `git diff --check` : PASS; avertissements Git de conversion LF→CRLF sur des modifications préexistantes.
- Le formatage au clavier/souris et la revue responsive ne sont pas vérifiés en navigateur.

## Statut

PARTIAL : trois zones et formats sont traçables et passent les contrôles automatiques ; formatage réel et adaptation visuelle restent à confirmer en navigateur.
