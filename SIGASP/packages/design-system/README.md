# SIGASP Design Language (SDL)

Version: 1.1
Date: 2026-07-03

Ce package centralise les artefacts partageables du Design System SIGASP: tokens, conventions d'identite visuelle et contrats destinés a React, Electron et futurs clients mobiles.

Le rendu React courant vit dans `frontend/src/design-system`. Ce package expose la partie partageable et stable.

## Structure

```text
packages/design-system/
  package.json
  tokens/
    sdl-tokens.json
    index.js
```

## Exports

```js
import tokens from "@sigasp/design-system/tokens";
```

Exports declares:

- `@sigasp/design-system/tokens`
- `@sigasp/design-system/tokens.json`

## Objectifs

- cohérence visuelle SIGASP ;
- partage entre frontend et Electron ;
- documentation Storybook ;
- composants accessibles et performants.

## Tokens

Familles disponibles:

- `color.brand`
- `color.semantic`
- `color.domain`
- `color.surface`
- `color.text`
- `space`
- `radius`
- `shadow`
- `font`

## Regles

- Les nouveaux tokens doivent etre ajoutes ici avant une diffusion multi-client.
- Les composants React restent dans `frontend/src/design-system` tant qu'ils dependent fortement de React/Tailwind.
- Les futurs clients Electron/mobile doivent consommer les tokens JSON plutot que recopier des valeurs CSS.
