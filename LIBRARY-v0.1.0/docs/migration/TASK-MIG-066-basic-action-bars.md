# MIG-066 — barres d’action des formulaires Gull

## Correspondance

- Source : `TEMPLATE/gull/html/src/basic-action-bar.html`.
- Cible : `/forms/layouts`, composant `apps/web/components/forms/FormLayoutsPage.jsx`.
- Six dispositions ajoutées : actions standard, sans habillage, alignées à droite, pied coloré, actions multiples et commandes en haut et en bas. Chaque variante montre des champs non sensibles et des choix de communication.
- Les boutons « valider », « annuler » et « supprimer » sont des démonstrations locales explicites ; aucune action métier n’est exécutée. La variante avec lien externe de la source n’est pas reprise faute de destination pertinente.

## Validation

- `form-layouts-migration.test.mjs` vérifie les six variantes source/cible et la référence complémentaire.
- Test ciblé 2/2, suite complète 157/157, lint et build de production PASS après ce lot. Validation navigateur responsive encore en attente.
