# Security

SIGASP suit une strategie Security-First.

## Regles non negociables

- Aucune route metier sans authentification.
- Aucune route metier sans permission RBAC.
- Aucune donnee metier centrale sans `tenant_id` et `organization_id`.
- PostgreSQL RLS doit etre active et forcee sur les nouvelles tables metier.
- Les suppressions metier doivent utiliser `deleted_at` lorsque le modele le permet.
- Les operations sensibles doivent alimenter audit, workflow, documents, notifications et sync offline.

## Roles

Le backend reste la source d'autorite. Le frontend peut masquer des actions, mais ne remplace jamais les controles serveur.

## Secrets

Les comptes seed et secrets de developpement ne doivent pas etre utilises en production reelle.
