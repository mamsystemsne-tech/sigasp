# SIGASP V038 — Executable Project

## Démarrage
```bash
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

## Applications
- apps/api : API métier et PostgreSQL
- apps/web : interface Next.js
- apps/desktop : shell Electron
- apps/mobile : socle mobile

## Règle
Le dossier documentaire V037 est conservé dans ce projet comme référentiel de livraison.
