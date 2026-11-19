# START HERE — SIGASP V038

## Objectif
V038 transforme le dossier consolidé en structure de projet exécutable.

## Ordre
1. PROJECT_README.md
2. 01_ARCHITECTURE/ARCHITECTURE.md
3. 03_AI_AGENTS/
4. 04_PROMPTS/
5. 05_TASKS/
6. apps/
7. 07_DEPLOYMENT/
8. 08_QUALITY/

## Commandes
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
