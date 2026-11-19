# Architecture V030

apps/api
├── security
│   ├── auth.service
│   ├── jwt.guard
│   └── permissions.guard
├── modules
│   ├── administration
│   ├── procurement
│   ├── inventory
│   ├── workflow
│   └── finance
└── infrastructure
    └── database

Chaque mutation doit passer par un service et être auditée.
