# MIG-199 - Contacts du Dashboard V2

## Correspondance source -> cible

- Sources Gull : `TEMPLATE/gull/html/src/dashboard.v2.html` et les variantes `layout1/dashboard2.html`, `layout2/dashboard2.html`, `layout4/dashboard2.html`, panneau `Mutual Friends`.
- Cible : `/dashboard/v2`, panneau `Contacts`.
- Assets Gull : les portraits de démonstration ne sont pas repris; la cible affiche une initiale dérivée du nom réel.

## Comportement et données

- Le serveur charge jusqu'à six contacts appartenant à l'utilisateur de la session active; la sélection Prisma se limite aux champs affichés.
- La recherche nom/e-mail utilise le GET `/api/contacts` existant, protégé par session et filtré par propriétaire. Le champ et la liste restent accessibles au clavier; les résultats et erreurs sont annoncés.
- Les fiches sont reliées à `/contacts/[id]`. Le statut est explicitement présenté comme le statut indiqué dans la fiche, sans le qualifier de présence temps réel.
- Les liens et boutons d'invitation Facebook/Twitter du template ne sont pas repris, car aucun contrat de partage ou de relation d'amitié n'existe.

## Vérifications

- Tests de source/sécurité ciblés : PASS, 3/3. Suite complète : PASS, 218/218. ESLint : PASS. Build production : PASS, 116 routes.
- Playwright : `@playwright/test` installé dans `apps/web`; le smoke test du formulaire de connexion et du refus serveur a réussi dans les projets Chromium bureau et mobile, 2/2. Le logo local renvoie aussi 200 avec le serveur autonome. Le Chromium local existant a été utilisé; le téléchargement d'une révision dédiée et le nettoyage du runner Windows restent PARTIAL. Détails : [TASK-MIG-202-playwright-standalone-smoke.md](./TASK-MIG-202-playwright-standalone-smoke.md).
- La matrice JSON et `git diff --check` passent.
- Statut : PARTIAL jusqu'aux contrôles et à la revue authentifiée du Dashboard V2 aux largeurs 360, 390, 768, 1024, 1440 et 1920 px.
