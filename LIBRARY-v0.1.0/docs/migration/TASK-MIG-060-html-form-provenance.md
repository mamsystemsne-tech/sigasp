# MIG-060 — audit HTML Gull des formulaires

## Périmètre et constat

- Source `image.cropper.html` : l’écran Gull identifie explicitement Image Cropper et charge Cropper CSS. La cible `/forms/img-cropper` accepte un fichier image, affiche et ajuste localement un cadrage, puis exporte un PNG carré. La source HTML est ajoutée comme référence complémentaire ; les interactions ne sont pas identiques et la validation visuelle navigateur de cette référence reste à faire.
- `multi-column-forms.html` présente des grilles distinctes à deux et trois colonnes, avec variantes horizontales. `/forms/layouts` expose quatre autres dispositions (horizontale, verticale, libellé gauche et dropdown), pas ces grilles. Elle n’est donc pas déclarée comme source de cette route.
- `default-form.html` est une page formulaire généraliste et contient plusieurs panneaux de formulaire horizontaux. Elle ne constitue pas une référence précise pour les exemples ciblés actuels de `/forms/basic`; aucune attribution n’est ajoutée.

## Validation

- Le test `forms-html-provenance.test.mjs` vérifie le titre et l’asset de la source, le traitement local de l’image et la correspondance de route dans la matrice.
- L’ajout de provenance n’affirme pas une parité visuelle. Revue navigateur et responsive requises avant validation complète.
