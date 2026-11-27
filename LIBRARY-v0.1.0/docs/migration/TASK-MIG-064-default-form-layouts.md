# MIG-064 — dispositions HTML de formulaire par défaut

## Correspondance

- Source : `TEMPLATE/gull/html/src/default-form.html`.
- Route cible : `/forms/basic`, composant `apps/web/components/forms/BasicFormsPage.jsx`.
- Ajout de formulaires localisés en disposition simple, horizontale et avec séparateur, plus des choix de préférences de communication. Les actions de démonstration ne transmettent ni ne persistent les champs.
- Les champs d’abonnement/valeur et de titulaire présents dans l’archive sont omis : aucun contrat métier ne les justifie et la page doit rester une démonstration sans collecte de données financières.

## Validation

- Le test `basic-forms-migration.test.mjs` vérifie les quatre sections pertinentes de l’HTML et la provenance déclarée.
- Suite complète : 157/157 PASS ; lint : PASS ; build de production après ajout : PASS.
- Revue navigateur responsive à 360, 390, 768, 1024, 1440 et 1920 px encore requise. La matrice conserve donc l’état visuel en attente.
