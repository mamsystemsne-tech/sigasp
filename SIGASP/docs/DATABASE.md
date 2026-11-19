# Database Model

SIGASP evolue vers un modele ERP enterprise integre, sans suppression des modules existants.

## Socle obligatoire

Toute nouvelle entite metier creee a partir de la tranche enterprise porte:

- `tenant_id`
- `organization_id`
- `workflow_instance_id`
- `created_by`
- `updated_by`
- `deleted_at`
- `audit_version`
- `sync_status`

Les tables metier creees par les migrations enterprise activent PostgreSQL RLS avec isolation par `tenant_id` ou `organization_id`.

## Migrations recentes

- `202606240001_create_programs_and_donors_tables.js`: programmes, activites, bailleurs, subventions et partenaires.
- `202606250001_add_programs_and_donors_rls.js`: RLS PostgreSQL sur programmes et bailleurs.
- `202606250002_add_enterprise_domain_model.js`: extension du modele gouvernance, pharmacie, stocks, distribution, finance, comptabilite, notifications et documents.
- `202606250003_create_commercial_and_enterprise_extensions.js`: ventes, caisse, facturation, accounting et extensions inventory/pharmacy/procurement/compliance/analytics.

## Domaines couverts

- Gouvernance organisationnelle
- Securite, roles et permissions
- Programmes, projets, activites, bailleurs et subventions
- Fournisseurs et contrats
- Produits, categories, types, fabricants, lots et chaine du froid
- Approvisionnement, RFQ/offres, commandes et receptions
- Entrepots, stocks, mouvements, reservations et inventaires
- Distribution
- Finance, engagements, paiements, budgets et lignes budgetaires
- Comptabilite, journaux, ecritures, grand livre, devises et exercices fiscaux
- Workflow, audit, documents, notifications et sync offline
- Sales, cash management, invoicing, rules, compliance et analytics

## Principe de compatibilite

Les tables historiques restent en place. Les nouvelles tables servent de couche de convergence enterprise et les modules applicatifs existants continueront a etre durcis progressivement au lieu d'etre remplaces.
