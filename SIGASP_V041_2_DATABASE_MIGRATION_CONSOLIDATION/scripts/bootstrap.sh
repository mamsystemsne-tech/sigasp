#!/usr/bin/env sh
set -eu
cp -n .env.example .env || true
npm install
docker compose up -d postgres
npm run db:migrate
npm run db:seed
echo "Bootstrap completed. Start services with: npm run dev"
