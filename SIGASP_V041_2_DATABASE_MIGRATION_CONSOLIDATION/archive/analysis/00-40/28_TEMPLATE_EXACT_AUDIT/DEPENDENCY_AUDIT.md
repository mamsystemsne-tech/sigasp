# Audit exact des dépendances

## Racine
- `@axe-core/playwright` ^4.13.0
- `concurrently` ^9.2.1

## Web
### Production
- `@emotion/react` ^11.14.0
- `@emotion/styled` ^11.14.0
- `@mui/icons-material` ^7.3.1
- `@mui/material` ^7.3.1
- `next` ^16.0.1
- `react` ^19.2.0
- `react-dom` ^19.2.0

### Développement
- `@axe-core/playwright` ^4.13.0
- `@playwright/test` ^1.55.0
- `@tailwindcss/postcss` ^4.1.12
- `@testing-library/jest-dom` ^6.8.0
- `@testing-library/react` ^16.3.0
- `autoprefixer` ^10.4.21
- `eslint` ^9.35.0
- `eslint-config-next` ^16.0.1
- `jest` ^30.0.5
- `jest-environment-jsdom` ^30.0.5
- `tailwindcss` ^4.1.12

## API
### Production
- `@nestjs/common` ^11.1.5
- `@nestjs/core` ^11.1.5
- `@nestjs/platform-express` ^11.1.5
- `dotenv` ^17.2.1
- `knex` ^3.1.0
- `pg` ^8.16.3
- `qs` 6.16.0
- `reflect-metadata` ^0.2.2
- `rxjs` ^7.8.2

### Développement
- `@nestjs/cli` ^11.0.10
- `@nestjs/schematics` ^11.0.7
- `@nestjs/testing` ^11.1.5
- `eslint` ^9.35.0
- `jest` ^30.0.5

## Décision
Les versions du template sont la baseline de migration. Toute mise à niveau doit être
testée indépendamment ; aucune version n'est remplacée arbitrairement.
