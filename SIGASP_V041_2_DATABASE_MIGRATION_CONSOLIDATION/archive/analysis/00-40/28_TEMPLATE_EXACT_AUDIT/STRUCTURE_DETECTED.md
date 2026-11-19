# Structure réellement détectée

TEMPLATE/
├── apps/
│   ├── web/      Next.js App Router
│   └── api/      NestJS + Knex
├── docker-compose.yml
├── package.json
├── package-lock.json
├── .github/
└── scripts/

Le Web contient des pages Dashboard, Calendar, Chat, Contacts, Finance, Forms,
Icons, Inbox, Invoice et d'autres composants de démonstration.

Décision SIGASP : conserver le shell/layout et les composants réutilisables,
retirer progressivement les domaines métier fictifs et les remplacer par Achats,
Stocks, Workflow, Finance, Rapports et Administration.
