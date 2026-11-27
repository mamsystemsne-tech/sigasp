# TASK-MIG-037 — Onglets du profil Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/pages/user-profile/user-profile.component.html` et `.ts` | `/pages/profile` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/pages/user-profile/user-profile.component.html` et `.ts` | `/pages/profile` |
| `TEMPLATE/apps/web/app/pages/profile/page.jsx` | Référence historique complémentaire |

Les templates et composants Angular des deux éditions Gull sont identiques. La source contient quatre onglets : Timeline, About, Friends et Photos. Les trois premiers seulement apparaissaient dans l’audit préliminaire ; Photos est également présent dans le template.

## Migration

- Les quatre onglets sont désormais interactifs avec activation au clic, navigation clavier fléchée, Home/End, focus roving, relations ARIA tablist/tab/tabpanel.
- About présente seulement le nom, l’adresse e-mail et le rôle de la session serveur déjà fournie à la page ; les champs personnels Gull sans source (naissance, lieu, métier, etc.) sont exclus.
- Timeline, Friends et Photos indiquent clairement qu’aucune source correspondante n’est connectée. Aucun événement, ami, portrait ou média fictif Gull n’est repris.
- Le profil garde son identité de session et ses informations de sécurité. Le contenu d’activité générique ambigu (« dernière connexion ») est retiré.
- Le contenu interactif est isolé dans un petit Client Component ; l’authentification et l’obtention de l’utilisateur restent côté serveur. Aucun runtime n’est importé depuis `TEMPLATE/`.
- Les libellés des onglets et des états vides sont localisés en français, cohérents avec l’interface LIBRARY. Les titres de référence Gull en anglais restent couverts côté source et sont associés aux libellés français dans le test de migration.

## Validation

- Parité HTML/TypeScript compact/large, quatre onglets, états neutres, données de session, clavier/ARIA, absence des personnes fictives, route et protection serveur : tests ciblés **PASS**, 3/3.
- Après localisation française : `node --test profile-migration.test.mjs` — **PASS**, 3/3 ; `npm.cmd run lint` depuis `apps/web` — **PASS**.
- `npm test --workspace @library/web` : **PASS**, 127/127.
- `npm run lint --workspace @library/web` et `npm run build --workspace @library/web` : **PASS**.
- Validation navigateur authentifiée : **PASS** — 4 onglets présents ; `End`, `ArrowLeft` et `Home` sélectionnent respectivement Photos, Relations et Activité. La route a été contrôlée en petit et grand format, et aux largeurs 360, 390, 768, 1024, 1440 et 1920 px sans débordement horizontal.

## Statut

`PASS — quatre onglets Gull interactifs et localisés, clavier/ARIA et affichage responsive vérifiés en navigateur authentifié. Données d’activité, de relations et de photos volontairement indisponibles faute de sources réelles ; parité pixel-perfect non revendiquée.`
