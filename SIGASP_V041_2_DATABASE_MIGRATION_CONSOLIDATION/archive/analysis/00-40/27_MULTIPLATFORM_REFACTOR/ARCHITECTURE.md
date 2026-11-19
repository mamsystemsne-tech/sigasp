# Architecture cible

apps/
  web/        Next.js
  desktop/    Electron
  mobile/     Expo React Native
packages/
  ui/         composants partagés
  api-client/ client HTTP SIGASP
  contracts/  DTO et constantes
  config/     configuration partagée
backend/      API existante

## Principe
Une logique métier commune ne doit pas être dupliquée entre Web, Desktop et Mobile.
Les spécificités de rendu restent dans chaque application.
