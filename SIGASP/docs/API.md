# API

Les modules API existants restent compatibles. Les nouveaux domaines enterprise exposent une premiere surface de decouverte tenant-aware:

- `GET /api/sales`
- `GET /api/sales/:resource`
- `GET /api/cash`
- `GET /api/cash/:resource`
- `GET /api/invoicing`
- `GET /api/invoicing/:resource`
- `GET /api/accounting`
- `GET /api/accounting/:resource`
- `GET /api/rules`
- `GET /api/rules/:resource`
- `GET /api/inventory`
- `GET /api/inventory/:resource`
- `GET /api/pharmacy`
- `GET /api/pharmacy/:resource`
- `GET /api/procurement`
- `GET /api/procurement/:resource`
- `GET /api/compliance`
- `GET /api/compliance/:resource`
- `GET /api/analytics`
- `GET /api/analytics/:resource`

Chaque route exige authentification et permission RBAC `module:read`.

## Standard attendu

Les evolutions suivantes doivent conserver:

- validation Fastify JSON Schema;
- validation metier Zod ou service dedie quand necessaire;
- `authenticate` + `requirePermission`;
- isolation par `request.user.organizationId`;
- execution tenant-aware avec `withTenantContext` sur les mutations;
- audit, workflow, documents, notifications et sync offline pour les operations metier.
