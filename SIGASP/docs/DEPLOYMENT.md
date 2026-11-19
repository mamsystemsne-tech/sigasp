# Deployment

Voir aussi:

- [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
- [DEPLOYMENT_CHECKLIST_ADVANCED.md](DEPLOYMENT_CHECKLIST_ADVANCED.md)
- [DEPLOYMENT_RUNBOOK_POSTGRES.md](DEPLOYMENT_RUNBOOK_POSTGRES.md)

## Minimum production

- PostgreSQL disponible.
- Role applicatif non-owner, sans `BYPASSRLS`.
- Migrations executees.
- `JWT_SECRET` robuste.
- Cookies refresh securises.
- Monitoring et logs actifs.
- Compte seed remplace ou desactive.
