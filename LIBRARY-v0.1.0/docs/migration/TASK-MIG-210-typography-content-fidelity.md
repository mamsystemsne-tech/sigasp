# MIG-210 — fidelité de la galerie typographique Gull

## Correspondance

- Source principale : `TEMPLATE/gull/html/src/typography.html`.
- Variantes de layout supplémentaires : `layout1`, `layout2`, `layout3` et `layout4`.
- Cible : `/uikits/typography`, dans `BootstrapReferencePage.jsx`.

## Contenu porté dans la cible

- Cinq familles distinctes : Headings, General, Text, Link et Divider.
- Six niveaux de titres normaux et colorés, le sous-titre, trois tailles d’affichage et le paragraphe lead.
- Mise en forme des éléments HTML, abréviations accessibles et deux citations.
- Graisses, casse, couleurs d’état, échantillons de liens navigables vers la même page et séparateur.
- Les contenus de démonstration restent identifiés comme exemples; aucun contenu d’affaire Gull n’est présenté comme réel.

## Validation

- Tests : les cinq éditions Gull ont les cinq familles, deux citations et trois tailles d’affichage; suite web 232/232 PASS.
- ESLint PASS; build production PASS, 117 routes.
- Playwright authentifié : route explicitement vérifiée et passe des 34 routes encore ouvertes aux six largeurs, aucun débordement; les cinq familles et variantes, six niveaux de titres et la couleur calculée des liens sont vérifiés. La passe visuelle cible/source de base aux largeurs 360 et 1440 px a été inspectée.
- Runner Windows resté actif après `ok 1` puis interrompu; code final PARTIAL.

## Limite conservée

- Les sources layout1/2/3/4 ont la même structure de contenu, vérifiée par test. Le rendu du contenu Gull principal est comparé visuellement à la cible; les shells complets de ces quatre variantes n’ont pas été capturés. Le statut de route reste partiel jusqu’à leur revue ou à la preuve globale correspondante.
