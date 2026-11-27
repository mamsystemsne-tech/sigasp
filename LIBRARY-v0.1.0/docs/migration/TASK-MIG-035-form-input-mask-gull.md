# TASK-MIG-035 — Masques de saisie Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/input-mask/input-mask.component.html` et `.ts` | `/forms/input-mask` | Source Angular large |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/forms/input-mask/input-mask.component.html` et `.ts` | `/forms/input-mask` | Template et contrôleur identiques à l’édition large |
| `TEMPLATE/apps/web/app/forms/input-mask/page.jsx` | `/forms/input-mask` | Référence historique complémentaire |

## Structure et écarts

- Les trois motifs ISBN Gull (tirets, espaces, barres obliques), le téléphone américain et la date `MM/DD/YYYY` sont disponibles dans l’interface.
- Les formats locaux déjà présents dans LIBRARY (téléphone et date `JJ/MM/AAAA`) sont conservés.
- Les entrées filtrent et formatent les chiffres, maintiennent le curseur lors de l’édition, mais ne valident pas le numéro ISBN, le téléphone ni le calendrier.
- Le champ MasterCard est omis pour ne pas solliciter de donnée financière ; le bouton submit Gull et son traitement `console.log` sont également supprimés. Aucune valeur n’est envoyée ou enregistrée.
- La route reste sous le layout serveur protégé. Aucun runtime Angular ou code `TEMPLATE/` n’est importé.
- Les titres et libellés orientés utilisateur sont localisés en français ; le format date américain reste explicite (`MM/JJ/AAAA`) pour distinguer l’ordre du format local (`JJ/MM/AAAA`).
- Le recadrage génère et permet de télécharger explicitement un PNG carré 100 × 100 via canvas. Zoom, rotation et positions horizontale/verticale contrôlent le cadrage ; le traitement reste local et aucun upload n’est fait.
- Le canevas carré d’aperçu permet de déplacer l’image au pointeur ou au toucher et d’ajuster le cadre carré de 40 à 100 % avec une poignée. Le curseur dédié assure le même réglage au clavier ; le PNG reste carré 100 × 100 et représente le contenu du cadre choisi.
- L’outil Gull ne configure pas de dimensions fixes de sélection ni de taille de sortie ; la cible conserve un cadre carré réglable et une sortie locale fixe 100 × 100.

## Validation

- Parité template/contrôleur compact et large : vérifiée par le test de migration.
- Les tests unitaires couvrent le formatage ISBN, téléphone, date, le rejet du premier chiffre téléphone interdit et la position du curseur.
- Après localisation : `node --test forms-input-mask-image-cropper-migration.test.mjs` — **PASS**, 6/6 ; `npm.cmd run lint` depuis `apps/web` — **PASS**.
- Après ajout du déplacement au pointeur : `node --test forms-input-mask-image-cropper-migration.test.mjs` — **PASS**, 7/7 ; les tests vérifient les bornes, les axes immobiles et la conversion des déplacements en positions de cadrage.
- Le cadre redimensionnable est validé par tests de géométrie : le cadre d’aperçu change de taille, les limites de déplacement suivent le cadre et le facteur de recadrage PNG augmente lorsque le cadre diminue.
- Validation navigateur authentifiée du redimensionnement : **PASS**. La commande clavier règle 100 → 50 %, le contour blanc se déplace dans l’aperçu, et la poignée règle 50 → 60 %. Les images PNG générées à 60 % et 100 % ont des échantillons de pixels différents ; le résultat demeure un Blob PNG de 100 × 100. Aucun débordement horizontal aux largeurs de contenu 360, 390, 768, 1024, 1440 et 1920 px.
- Pour cette modification, tests ciblés 8/8, suite web 134/134, lint et `git diff --check` : **PASS**.
- Suite web complète : `npm test` — **PASS**, 131/131 ; `npm run lint --workspace @library/web` — **PASS** ; `git diff --check` — **PASS**. Le build n’a pas été relancé afin de ne pas perturber le serveur de développement utilisé pour la validation navigateur.
- Parcours navigateur authentifié : glissement horizontal modifie la position de cadrage (50 → 70), génération produit un PNG 100 × 100 (`image/png`, Blob de 1 587 octets) lié à `library-crop.png`. Aux six largeurs demandées, `scrollWidth` égale `clientWidth` : aucun débordement horizontal. Le téléchargement est présenté par le lien Blob ; le gestionnaire de téléchargement du navigateur partagé n’a pas émis d’événement téléchargeable pendant le contrôle.
- `npm test` : **PASS**, 128/128.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; la route `/forms/input-mask` est rendue sous le layout protégé.
- Parcours navigateur authentifié : ISBN, téléphone Gull et date américaine formatés à l’affichage ; le recadrage carré local est généré et téléchargeable ; aucune donnée financière, soumission ou téléversement n’est présent : **PASS**.
- Responsive navigateur authentifié : **PASS** aux largeurs 360, 390, 768, 1024, 1440 et 1920 px, sans débordement horizontal.

## Statut

`PARTIAL — formats sûrs, déplacement et redimensionnement du cadrage, sortie PNG locale et rendu responsive authentifié validés ; la carte bancaire et l’envoi fictif sont retirés ; les masques n’effectuent pas de validation métier.`
