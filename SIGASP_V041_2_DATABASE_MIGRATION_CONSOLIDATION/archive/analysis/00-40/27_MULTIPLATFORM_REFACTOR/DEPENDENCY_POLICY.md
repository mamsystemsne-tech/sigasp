# Politique de dépendances

- Une seule source de vérité par dépendance.
- Versions verrouillées par lockfile.
- Pas de dépendance inutilisée.
- Audit de vulnérabilités avant release.
- Vérifier compatibilité Next.js / React / Electron / Expo.
- Les dépendances natives Mobile ne sont pas automatiquement partageables avec Web.
- Electron doit conserver contextIsolation=true et nodeIntegration=false.
