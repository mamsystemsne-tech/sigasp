# TASK-MIG-020 — Saisie masquée et aperçu local d’image

## Correspondance Gull → LIBRARY

| Source | Route cible | Contenu |
|---|---|---|
| `TEMPLATE/apps/web/app/forms/input-mask/page.jsx` | `/forms/input-mask` | Formatage local téléphone et date |
| `TEMPLATE/apps/web/app/forms/img-cropper/page.jsx` | `/forms/img-cropper` | Sélection locale, aperçu, zoom et rotation |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/img-cropper/img-cropper.component.html` et `.ts` | `/forms/img-cropper` | Référence Angular : `ngx-img-cropper` dans une modale |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/forms/img-cropper/img-cropper.component.html` et `.ts` | `/forms/img-cropper` | Variante compacte ; HTML/TS identiques à la large |

Les composants Angular input-mask et image-cropper sont identiques dans les références compact et large. La parité Angular est vérifiée par tests sur les fichiers conservés dans `TEMPLATE/`. La référence Angular input-mask ajoute des masques ISBN et carte bancaire ; la carte est omise, et les masques sûrs sont repris dans le composant cible.

## Ajustements

- Le formatage téléphone/date conserve la position du curseur pour permettre les corrections au milieu du texte.
- Les caractères non numériques sont supprimés et les longueurs sont bornées par les groupes du masque.
- Le masque est une aide de saisie seulement : il ne valide pas un numéro ou une date calendaire et ne remplace pas une validation serveur. Cette validation métier est volontairement hors périmètre tant qu’un contrat d’usage n’est pas défini.
- L’aperçu image utilise une URL objet locale révoquée au changement de fichier ou au démontage. Le zoom et la rotation transforment l’aperçu ; il ne s’agit pas d’une extraction de pixels dans un fichier recadré.
- Le zoom et la rotation sont inactifs sans image ; le cadrage peut être réinitialisé ou l’image retirée.
- Aucun fichier n’est téléversé ni exporté. Le recadrage n’est pas persisté ni produit comme fichier.
- L’Angular Gull utilise `ngx-img-cropper` et une modale avec aperçu de la sortie recadrée. LIBRARY garde une interface locale d’aperçu avec zoom/rotation ; elle ne réalise pas encore de sélection de zone, de recadrage pixel ni de sortie d’image. Ce manque fonctionnel demeure explicite et la route est partielle.
- Les commandes restent accessibles au clavier avec des libellés, états désactivés et indicateurs de focus visibles.

## Validation

- Tests de formatage, de position du curseur, de cycle de vie URL locale, protection et correspondance route/source : inclus dans `apps/web/forms-input-mask-image-cropper-migration.test.mjs`.
- Lint et build production : exécutés après implémentation.
- `/forms/input-mask` : parité Angular compact/large testée ; accès authentifié, insertion/formatage téléphone, affichage `31/02/2025` comme démonstration de formatage (sans validation calendaire) et responsive sans débordement aux six largeurs 360, 390, 768, 1024, 1440 et 1920 px — **PASS**.
- `/forms/img-cropper` : la parité des templates et contrôleurs Angular est testée. Accès authentifié et ouverture du sélecteur natif vérifiés. Sélection d’une image de test locale, rendu de l’aperçu depuis une URL `blob:`, zoom (100 → 105 %), rotation (0 → 5°), reset, suppression, désactivation des contrôles sans image et révocation de l’ancienne URL vérifiés en navigateur — **PASS** pour l’aperçu local.
- Les deux routes ont été vérifiées sans débordement horizontal aux six largeurs de référence (12/12 mesures). Inspection visuelle du layout cible effectuée ; comparaison pixel-perfect avec la source et production/export d’un fichier recadré restent hors périmètre.

## Statut

`PARTIAL — motifs sûrs ISBN/téléphone/date tracés, aperçu local et zoom/rotation vérifiés ; sélection de zone et production/export d’un véritable recadrage, validation métier des dates et parité pixel-perfect restent ouverts.`
