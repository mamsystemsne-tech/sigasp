# TASK-MIG-011 — Grille et détail des contacts Gull

## Correspondance des routes

| Référence Gull | Route LIBRARY | État |
|---|---|---|
| `TEMPLATE/gull/html/src/contact-page.html` | `/contacts/grid` | Grille de contacts réels, filtrée par propriétaire |
| `TEMPLATE/gull/html/src/contact-detail.html` | `/contacts/[id]` | Fiche de contact réel, filtrée par propriétaire |

## Comportement migré

- La grille reprend la recherche et les cartes du modèle Gull tout en chargeant uniquement les contacts de l’utilisateur connecté via `GET /api/contacts`.
- La liste principale offre un lien vers la grille ; chaque nom ou action de carte ouvre sa fiche.
- La fiche rend le nom, l’e-mail, le statut enregistré et la date d’ajout du contact sélectionné.
- La route de détail et son API vérifient la session côté serveur et imposent le propriétaire dans chaque lecture. Un identifiant invalide ou un contact appartenant à un autre compte est introuvable.
- La pagination de la grille utilise la pagination serveur déjà présente ; erreurs, chargement et résultat vide sont annoncés.
- Aucun nom, avatar, adresse, numéro, rôle, compteur social ou activité de démonstration du template n’est présenté comme une donnée utilisateur.

## Écarts et limites

- Les contenus `Home`, `Profile`, `Edit Contact`, la chronologie et les actions sociales de `contact-detail.html` reposent sur des données de démonstration et ne correspondent à aucun contrat API cible ; ils ne sont pas activés.
- L’édition et la suppression restent hors périmètre, le contrat contacts disponible ne les définit pas.
- Aucune parité visuelle pixel-perfect n’est revendiquée ; seuls les champs et comportements réellement disponibles sont migrés.

## Validation

- Tests automatisés de correspondance des sources, des routes, du filtrage par propriétaire et de l’absence de données de démonstration : **PASS**, inclus dans `npm test` (48 tests, 0 échec).
- `npm run test:contacts-integration` : **PASS** contre le build production et PostgreSQL local ; détail propriétaire, accès non authentifié et refus d’accès à un contact d’un autre propriétaire.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; les routes `/contacts/[id]` et `/contacts/grid` sont générées en rendu dynamique.
- Parcours navigateur authentifié : **PASS** ; la grille ouvre le détail du contact réel et la navigation de retour vers la liste est disponible.
- Responsive navigateur : **PASS**, aucun débordement horizontal aux six largeurs 360, 390, 768, 1024, 1440 et 1920 px sur `/contacts/grid` et `/contacts/[id]` (12/12 mesures).
- Revalidation production du 26 octobre 2026 : compte local authentifié, création d’un contact QA non réel, apparition dans la liste et la grille, ouverture de sa fiche, retour accessible ; 12/12 mesures sans débordement sur les deux routes. L’entrée QA a été supprimée après le contrôle.
- `npm run test:contacts-integration --workspace @library/web` : **PASS** pendant cette revalidation ; créations temporaires, accès anonyme, origine non fiable, détail propriétaire/non propriétaire, recherche, filtre et isolement de comptes confirmés ; les données de test sont nettoyées par le script.
- Parité visuelle pixel-perfect avec Gull : non revendiquée ; les éléments factices et interactions sans contrat sont explicitement exclus.

## Statut

`PARTIAL — grille et fiche data-driven, contrôles serveur, intégration et responsive validés ; interactions de démonstration Gull sans contrat exclues.`
