# TASK-MIG-021 — Validation des formulaires

## Correspondance Gull → LIBRARY

| Source | Route cible | Contenu |
|---|---|---|
| `TEMPLATE/gull/html/src/form.validation.html` et `assets/js/form.validation.script.js` | `/forms/validation` | Deux présentations des messages de validation, six champs requis et accord obligatoire |

Les deux éditions Angular Gull consultées ne déclarent pas de route `validation` dans leur module Forms. Leurs formulaires `basic` sont une référence distincte et comportent une confirmation différée fictive, qui n’est pas reprise.

## Comportement et écarts

- Les champs requis et l’accord sont contrôlés localement ; la première erreur reçoit le focus.
- Les messages restent dans le flux de page, y compris dans la variante compacte, afin de préserver la lisibilité et l’accessibilité.
- Les données de démonstration préremplies du HTML Gull ont été retirées.
- Les deux formulaires empêchent toute soumission ; aucun appel réseau, persistance ou succès métier n’est simulé.
- Les champs ne contiennent pas de donnée métier : tout flux réel doit être validé côté serveur lorsque son contrat sera défini.
- Les intitulés de champs sont localisés en français. Le lien de référence demeure l’export HTML Gull, car aucune route Angular `validation` n’existe dans les modules de l’édition large ni compacte.

## Validation

- **PASS** : tests ciblés (`node --test apps/web/form-validation-migration.test.mjs`, 2 tests), suite web complète (103 tests), lint et build de production.
- **PASS** : ouverture anonyme redirigée vers `/login?reason=unauthenticated`.
- **PASS** : navigateur authentifié ; les deux variantes signalent les sept contrôles invalides, le premier champ invalide reçoit le focus, les champs valides affichent le message local de réussite et « Effacer » restaure l’état initial.
- **PASS** : aucune requête non-GET/HEAD n’est émise lors d’une soumission valide ; aucune donnée n’est envoyée ou persistée.
- **PASS** : aucune largeur de document excédant la zone cliente aux six largeurs de référence (360, 390, 768, 1024, 1440 et 1920 px) ; captures inspectées aux largeurs mobile et desktop.
- Le rapprochement pixel-perfect avec Gull n’est pas revendiqué.
- Le compte de test et sa session temporaires ont été supprimés après vérification.
- Après localisation : test ciblé de MIG-014/021 **PASS**, 4/4 ; lint web **PASS**. Responsive authentifié revérifié aux six largeurs sans débordement.

## Statut

`MIGRATED — contrôles automatisés, comportement local, protection et responsive authentifié validés ; aucune soumission métier n’est revendiquée. Parité pixel-perfect hors périmètre.`
