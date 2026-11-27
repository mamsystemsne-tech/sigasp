# TASK-MIG-005 — Pages de session Gull

## Correspondance des routes

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/html/src/sessions/signin.html` | `/login` | Formulaire de connexion adapté et relié au POST `/api/auth/login` existant |
| `TEMPLATE/gull/html/src/sessions/forgot.html` | `/forgot-password` | Page d’aide indiquant que la réinitialisation n’est pas disponible et renvoyant vers l’administrateur |
| `TEMPLATE/gull/html/src/sessions/signup.html` | `/register` | Page informative ; aucune inscription publique ni connexion sociale factice |
| `TEMPLATE/gull/html/src/sessions/not-found.html` | `/others/404` | Page 404 adaptée |

Les anciennes URL `/sessions/signin`, `/sessions/forgot`, `/sessions/signup` et `/sessions/not-found` redirigent vers les routes consolidées. `/login` reste la route utilisée par le garde serveur, afin de préserver le contrat d’authentification.

## Éléments repris et actifs

- Composition Gull de formulaire en panneau partagé avec photographie, logo et fond pleine page.
- Assets copiés vers `apps/web/public/gull-assets/images/` ; aucun import runtime depuis `TEMPLATE/`.
- Formulaire login conservé sur le POST sécurisé existant, avec champs nommés, autocomplete et messages d’erreur génériques.
- Adaptation mobile : panneau photographique masqué sur petit écran ; formulaire pleine largeur dans une carte.
- Focus visible, labels associés, structure de titres et annonces de statut conservés.

## Écarts sécurité / comportement

- Les actions Google/Facebook présentes dans le template ne sont pas migrées : aucun fournisseur OAuth n’est configuré.
- La création de compte reste réservée à un administrateur conformément à la règle du projet ; la page `/register` explique la restriction.
- Le formulaire Gull de récupération de mot de passe n’est pas présenté comme actif : aucun mécanisme de récupération vérifié n’est configuré. L’utilisateur est dirigé vers l’administrateur.
- Les pages statiques et illustrations de démonstration du template ne constituent pas un service d’identité.

## Validation

- `npm test` : PASS, 26 tests, dont les nouveaux tests des quatre vues, de leurs assets, des aliases et de l’absence de formulaires d’inscription/récupération actifs.
- `npm run lint` : PASS.
- `npm run build` : PASS ; les routes `/login`, `/forgot-password`, `/register`, `/others/404` et les quatre chemins `/sessions/*` sont générés.
- Inspection navigateur du build production : connexion avec messages d’erreur, pages de récupération/inscription/404 ; aliases historiques redirigent vers leurs routes cibles.
- Responsive navigateur aux largeurs 360, 390, 768, 1024, 1440 et 1920 px pour les quatre pages : 24/24 mesures sans débordement horizontal du document.
- Assets du logo et des deux photographies chargés ; le panneau photographique est masqué sous le breakpoint `md` et visible à partir de 768 px.
- Le parcours d’authentification POST et la session ne sont pas retestés dans ce lot ; le handler existant n’a pas été changé. Le précédent test d’intégration auth/PostgreSQL reste sa preuve de comportement.

## Statut

`PARTIAL — écrans et responsivité vérifiés ; aucun fournisseur social ni workflow de récupération n’est configuré.`
