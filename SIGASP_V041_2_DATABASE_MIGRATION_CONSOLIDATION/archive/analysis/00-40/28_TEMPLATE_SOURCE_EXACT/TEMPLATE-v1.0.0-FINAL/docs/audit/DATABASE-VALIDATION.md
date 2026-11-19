# PostgreSQL validation

**Status: PASS (local development Docker environment)**

| Command | Result |
| --- | --- |
| `docker compose up -d postgres` | `template-postgres` running |
| `npm.cmd run db:migrate` | Successful; migrations already up to date |
| `npm.cmd run db:seed` | Successful; one development seed executed |
| Knex count query | users 2, products 3, contacts 4, invoices 1, messages 1, events 1, chat_messages 0 |

The seed has a production guard: it throws when `NODE_ENV=production`. The default `template-local-development` password remains development-only seed data.

The `chat_messages` table is present but has no seeded row. The table and its schema were validated by migration; a complete authenticated API-flow test remains part of TASK-124/128.
