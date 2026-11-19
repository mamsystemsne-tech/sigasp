# Contributing

## Principes

- Ne pas supprimer un module existant sans deprecation explicite.
- Ajouter une migration additive pour toute evolution de schema.
- Preferer les modules feature-based avec routes, service et repository.
- Garder la logique metier hors des routes.
- Ajouter ou mettre a jour les tests selon le risque.
- Mettre a jour [DECISIONS.md](DECISIONS.md) pour tout choix structurant.

## Nouvelles entites

Toute nouvelle table metier doit porter:

- `tenant_id`
- `organization_id`
- `workflow_instance_id`
- `created_by`
- `updated_by`
- `deleted_at`
- `audit_version`
- `sync_status`
