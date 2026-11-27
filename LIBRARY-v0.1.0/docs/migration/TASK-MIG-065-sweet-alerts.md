# MIG-065 — dialogues Gull de type SweetAlert

## Correspondance

- Source : `TEMPLATE/gull/html/src/sweet.alerts.html` et `TEMPLATE/gull/html/src/assets/js/sweetalert.script.js`.
- Cible : `/uikits/alerts`, `apps/web/components/ui-kit/AlertsPage.jsx`.
- Ajout de dialogues natifs modaux pour message simple, titre, succès, information, avertissement, erreur, fermeture temporisée, saisie locale et confirmation. Le navigateur fournit le focus modal et la fermeture clavier ; les confirmations indiquent qu’aucune suppression n’est effectuée.
- Aucune dépendance SweetAlert2 n’est ajoutée. Le contenu HTML injecté et l’image distante de la source sont volontairement omis.

## Validation

- Le test `ui-kit-alerts-accordions.test.mjs` vérifie la source SweetAlert, le dialogue natif et ses variantes principales.
- Test ciblé 5/5, suite complète 157/157, lint et build de production : PASS après ce changement.
- Revue visuelle et interactions navigateur responsive encore en attente ; statut de route maintenu pending.
