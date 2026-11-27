# MIG-202 - Playwright et vérification du serveur autonome

## Périmètre

- Dépendance `@playwright/test` et commande `npm run test:e2e` dans `apps/web`.
- Projets Chromium bureau et mobile; smoke test du formulaire de connexion, du refus serveur d'une page protégée sans session et du logo Gull local.
- Le build copie `public/` et `.next/static/` dans le bundle autonome local, conformément au déploiement Docker.

## Preuve et limite

- Les deux projets ont réussi leurs assertions, y compris la réponse 200 du logo dans le serveur autonome.
- Le Chromium utilisé était déjà présent sur la machine; l'installation de la révision précise par `playwright install chromium` a été interrompue faute de progression du téléchargement CDN.
- Sous Windows, le processus Playwright reste actif après les deux succès et doit être interrompu. Le résultat des tests est PASS, mais le cycle complet du runner reste PARTIAL.
