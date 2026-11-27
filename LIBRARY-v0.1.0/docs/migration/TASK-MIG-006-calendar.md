# TASK-MIG-006 — Calendrier Gull vers LIBRARY

## Références et correspondances

- Source écran : `TEMPLATE/gull/html/src/calendar.html`
- Source interactions : `TEMPLATE/gull/html/src/assets/js/calendar.script.js`
- Contrat API historique : `TEMPLATE/docs/API-CONTRACTS.md`, événements du calendrier
- Cible : `/calendar`, protégée par le layout serveur de l’application
- API cible : `/api/calendar/events` et `/api/calendar/events/[id]`

## Fonctionnalités migrées

- Vues mois, semaine et jour avec navigation période précédente/suivante et retour à aujourd’hui.
- Palette de modèles d’événement, ajout par clic ou glisser-déposer sur une date et option de retrait du modèle après création.
- Déplacement par pointer drag (souris ou tactile) des événements persistés vers une autre date, en conservant l’heure locale et la durée ; le formulaire permet aussi de modifier les dates au clavier.
- Redimensionnement par glissement de la poignée de fin vers une date : les segments multi-jours apparaissent dans chaque journée concernée, la fin conserve son heure locale et le PATCH ne modifie que `endsAt`. Le formulaire reste l’alternative accessible pour régler l’heure précisément.
- Création, modification et suppression d’événements avec dates/heures et description.
- Événements persistés via Prisma/PostgreSQL et isolés par utilisateur connecté.
- Validation serveur des champs, des dates début/fin, de l’origine des mutations et de la taille du JSON ; les routes API refusent les accès sans session.
- Navigation latérale activée vers `/calendar`.

Les événements exemples fournis par Gull ne sont pas insérés comme données réelles. Les quatre libellés de la palette sont conservés comme options de formulaire statiques.

## Écarts par rapport à Gull

- Le runtime jQuery/FullCalendar n’est pas repris. Le calendrier emploie une grille React accessible et Tailwind.
- Le glissement de redimensionnement est à la journée (la grille n’est pas une échelle horaire) ; le réglage précis de l’heure de fin se fait dans le formulaire d’édition.
- Les données sont stockées dans `calendar_events`, avec suppression en cascade à la suppression du compte.

## Validation

- `npm test` : **PASS**, 31 tests, 0 échec.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS**, génération de `/calendar` et des deux Route Handlers.
- `npm run db:generate` : **PASS**, client Prisma 6.19.3 généré.
- `npm run db:migrate` : **PASS**, migration `20261019203000_calendar_events` appliquée à PostgreSQL local.
- `npm run test:calendar-integration` : **PASS** avec un `AUTH_SECRET` temporaire de test ; CRUD HTTP, session requise, validation de l’origine et des dates, filtrage de période incluant les événements qui chevauchent son début mais excluant une fin exactement à la borne, isolation des propriétaires et nettoyage vérifiés.
- Le test d’intégration vérifie également le PATCH des dates de déplacement et le refus de cette opération pour un autre propriétaire.
- L’ancien glisser-déposer HTML natif des événements est remplacé par Pointer Events, avec capture du pointeur et recherche de la cellule sous le pointeur. Le déplacement fonctionne à la souris et au toucher ; le clic simple reste réservé à l’ouverture du formulaire et les dates restent modifiables au clavier.
- **PASS** : validation navigateur authentifiée — déplacement d’un rendez-vous QA du 20 au 21 octobre 2026 avec PATCH HTTP 200 ; l’heure locale 09:00 et la durée d’une heure sont conservées. Le rendez-vous QA est supprimé après l’essai.
- **PASS** : redimensionnement navigateur à la souris par glissement de la poignée, extension au jour suivant puis réduction au jour d’origine ; PATCH HTTP 200 pour les deux gestes, segments multi-jours affichés, heure locale de fin conservée et données QA supprimées. L’alternative clavier ouvre l’édition de l’événement et enregistre la nouvelle fin via le formulaire.
- Parcours navigateur authentifié du build production : changement de vue, affichage de l’erreur de plage de dates invalide, puis création et suppression d’un événement **PASS**.
- Largeurs 360, 390, 768, 1024, 1440 et 1920 px : **PASS**, aucun débordement horizontal du document.
- Après redimensionnement Pointer Events : `node --test apps\web\calendar-migration.test.mjs` — **PASS**, 5/5 ; `npm test` — **PASS**, 133/133 ; `npm run test:calendar-integration` — **PASS** ; `npm run lint --workspace @library/web` et `git diff --check` — **PASS**. Six largeurs revérifiées en navigateur authentifié, sans débordement et sans événement QA restant. Le build n’a pas été relancé afin de préserver le serveur local partagé utilisé pour la validation navigateur.

Les mesures de largeur tiennent compte de la largeur réduite par la barre de défilement verticale du navigateur.
Le `AUTH_SECRET` local est une valeur d’exemple et ne convient pas à l’exécution : les contrôles d’intégration ont utilisé un secret temporaire, non commité. Définir un vrai secret aléatoire dans `.env` avant de lancer l’application normalement ; le fichier local n’a pas été modifié.

## Statut

`PARTIAL — persistance, CRUD, déplacement/redimensionnement Pointer Events à la journée et responsive validés ; réglage horaire précis via poignée et parité pixel-perfect FullCalendar non revendiqués.`
