# MIG-063 — dispositions de formulaires à plusieurs colonnes

## Correspondance

- Source : `TEMPLATE/gull/html/src/multi-column-forms.html`.
- Route cible : `/forms/layouts`, composant `apps/web/components/forms/FormLayoutsPage.jsx`.
- Quatre variantes ajoutées : deux et trois colonnes, chacune en disposition empilée et horizontale. Labels, aides, champs e-mail, groupes radio et pieds d’action sont repris et localisés.
- Les grilles se réduisent à une colonne sur mobile, deux sur écran moyen, puis trois pour les variantes concernées à partir du breakpoint large. Les actions sont locales et annoncent leur état ; aucune valeur n’est envoyée ou persistée.

## Validation et limites

- Le test `form-layouts-migration.test.mjs` couvre les quatre sections source et cible, l’adaptation responsive déclarée, la prévention de soumission et la référence de route.
- Tests complets : 157/157 PASS. ESLint : PASS.
- Build de production : PASS après les lots suivants. Revue navigateur aux largeurs 360, 390, 768, 1024, 1440 et 1920 px toujours requise avant validation visuelle complète.
