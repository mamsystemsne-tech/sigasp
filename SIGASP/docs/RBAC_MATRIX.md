# Matrice RBAC SIGASP

## Source de verite

La source de verite executable est `backend/src/common/rbac.js`.
Le frontend doit rester aligne via `frontend/src/services/rbac.js`, mais ne remplace jamais les controles backend.

Format des permissions:

```text
module:action
```

Actions courantes:

- `read`: consultation
- `create`: creation
- `update`: modification
- `delete`: suppression
- `receive`, `approve`, `award`, `execute`, `cancel`: actions metier specialisees
- `*`: toutes les actions d'un module

## Roles actifs

| Role | Usage | Niveau |
| --- | --- | --- |
| `SUPER_ADMIN` | Administration plateforme, organisations et securite globale | Plateforme |
| `ORG_ADMIN` | Administration complete d'une organisation | Organisation |
| `PROCUREMENT` | Achats, fournisseurs, commandes et demandes d'achat | Metier |
| `FINANCE` | Paiements, budgets, donnees financieres et rapports | Metier |
| `PHARMACY` | Catalogue, stock pharmacie et demandes liees aux produits | Metier |
| `WAREHOUSE` | Stock, entrepots, transferts et sorties/eliminiations | Metier |
| `AUDITOR` | Lecture seule et audit | Controle |
| `VIEWER` | Lecture operationnelle limitee | Consultation |
| `AGENT` | Role historique conserve en compatibilite | Legacy |

## Mapping legacy

Les anciens roles restent acceptes pour compatibilite, mais ne doivent plus etre proposes comme cible principale dans les nouveaux flux:

| Role legacy | Role normalise |
| --- | --- |
| `ADMIN` | `SUPER_ADMIN` |
| `MANAGER` | `ORG_ADMIN` |
| `AGENT` | `AGENT` |

## Regles critiques

- `AUDITOR` ne dispose que de permissions `*:read`.
- `AUDITOR` ne doit jamais avoir `sync:write`, `create`, `update`, `delete`, `approve`, `receive`, `award`, `execute` ou `cancel`.
- Les routes backend doivent utiliser `authenticate` puis `requirePermission(...)` pour les endpoints metier.
- Les endpoints self-service d'authentification peuvent rester limites a l'utilisateur courant lorsqu'ils ne gerent pas des donnees metier tierces.
- Le backend derive `tenant_id` et `organization_id` depuis l'acteur authentifie, pas depuis les payloads standards.

## Assignation des roles

| Acteur | Roles assignables |
| --- | --- |
| `SUPER_ADMIN` ou `ADMIN` legacy | `SUPER_ADMIN`, `ORG_ADMIN`, `PROCUREMENT`, `FINANCE`, `PHARMACY`, `WAREHOUSE`, `AUDITOR`, `VIEWER`, `AGENT` |
| `ORG_ADMIN` ou `MANAGER` legacy | `ORG_ADMIN`, `PROCUREMENT`, `FINANCE`, `PHARMACY`, `WAREHOUSE`, `AUDITOR`, `VIEWER`, `AGENT` |
| Autres roles | Aucun role assignable |

Les roles legacy `ADMIN` et `MANAGER` peuvent etre lus et normalises, mais la creation et la mise a jour d'utilisateurs doivent persister les roles enterprise correspondants.

## Matrice par role

| Module | Permission | SUPER_ADMIN | ORG_ADMIN | PROCUREMENT | FINANCE | PHARMACY | WAREHOUSE | AUDITOR | VIEWER | AGENT |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Auth | `auth:read` | Oui | Oui | Non | Non | Non | Non | Oui | Non | Non |
| Auth | `auth:manage` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Produits | `products:read` | Oui | Oui | Oui | Non | Oui | Oui | Oui | Oui | Oui |
| Produits | `products:create` | Oui | Oui | Non | Non | Oui | Non | Non | Non | Non |
| Produits | `products:update` | Oui | Oui | Non | Non | Oui | Non | Non | Non | Non |
| Produits | `products:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Stock | `stock:read` | Oui | Oui | Non | Non | Oui | Oui | Oui | Oui | Oui |
| Stock | `stock:create` | Oui | Oui | Non | Non | Oui | Oui | Non | Non | Oui |
| Stock | `stock:update` | Oui | Oui | Non | Non | Non | Oui | Non | Non | Non |
| Stock | `stock:delete` | Oui | Oui | Non | Non | Non | Oui | Non | Non | Non |
| Fournisseurs | `suppliers:read` | Oui | Oui | Oui | Non | Oui | Non | Oui | Oui | Oui |
| Fournisseurs | `suppliers:create` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Fournisseurs | `suppliers:update` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Fournisseurs | `suppliers:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Achats | `purchases:read` | Oui | Oui | Oui | Oui | Oui | Non | Oui | Oui | Oui |
| Achats | `purchases:create` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Oui |
| Achats | `purchases:update` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Achats | `purchases:receive` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Achats | `purchases:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Demandes d'achat | `purchase-requests:read` | Oui | Oui | Oui | Oui | Oui | Non | Oui | Oui | Oui |
| Demandes d'achat | `purchase-requests:create` | Oui | Oui | Oui | Non | Oui | Non | Non | Non | Oui |
| Demandes d'achat | `purchase-requests:update` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Demandes d'achat | `purchase-requests:approve` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Demandes d'achat | `purchase-requests:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Offres | `quotes:read` | Oui | Oui | Oui | Non | Non | Non | Oui | Oui | Oui |
| Offres | `quotes:create` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Oui |
| Offres | `quotes:update` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Offres | `quotes:award` | Oui | Oui | Oui | Non | Non | Non | Non | Non | Non |
| Offres | `quotes:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Paiements | `payments:read` | Oui | Oui | Non | Oui | Non | Non | Oui | Oui | Oui |
| Paiements | `payments:create` | Oui | Oui | Non | Oui | Non | Non | Non | Non | Non |
| Paiements | `payments:update` | Oui | Oui | Non | Oui | Non | Non | Non | Non | Non |
| Paiements | `payments:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Finance | `finance:read` | Oui | Oui | Non | Oui | Non | Non | Oui | Non | Oui |
| Finance | `finance:create/update/delete` | Oui | Oui | Non | Oui | Non | Non | Non | Non | Non |
| Organisations | `organizations:read` | Oui | Oui | Non | Non | Non | Non | Oui | Oui | Oui |
| Organisations | `organizations:create/update/delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Projets | `projects:read` | Oui | Oui | Non | Non | Non | Non | Oui | Oui | Oui |
| Projets | `projects:create/update/delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Abonnements | `subscriptions:read` | Oui | Oui | Non | Non | Non | Non | Oui | Non | Oui |
| Abonnements | `subscriptions:create/update/delete` | Oui | Non | Non | Non | Non | Non | Non | Non | Non |
| Alertes | `alerts:read` | Oui | Oui | Non | Non | Oui | Oui | Oui | Oui | Oui |
| Alertes | `alerts:create/update/delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Oui |
| Documents | `documents:read` | Oui | Oui | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| Documents | `documents:create` | Oui | Oui | Oui | Oui | Non | Non | Non | Non | Oui |
| Documents | `documents:update` | Oui | Oui | Non | Non | Non | Non | Non | Non | Oui |
| Documents | `documents:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Budgets | `budgets:read` | Oui | Oui | Non | Oui | Non | Non | Oui | Oui | Oui |
| Budgets | `budgets:create/update` | Oui | Oui | Non | Oui | Non | Non | Non | Non | Non |
| Budgets | `budgets:delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Entrepots | `warehouses:read` | Oui | Oui | Non | Non | Non | Oui | Oui | Oui | Oui |
| Entrepots | `warehouses:create/update/delete` | Oui | Oui | Non | Non | Non | Oui | Non | Non | Non |
| Transferts entre entrepots | `warehouse-transfers:read` | Oui | Oui | Non | Non | Non | Oui | Oui | Oui | Oui |
| Transferts entre entrepots | `warehouse-transfers:create/update/delete/approve` | Oui | Oui | Non | Non | Non | Oui | Non | Non | Oui pour `create` seulement |
| Eliminations stock | `stock-disposal:read` | Oui | Oui | Non | Non | Non | Oui | Oui | Oui | Oui |
| Eliminations stock | `stock-disposal:create/update/delete` | Oui | Oui | Non | Non | Non | Oui | Non | Non | Oui pour `create` seulement |
| Transferts internes | `internal-transfers:read` | Oui | Oui | Non | Non | Non | Oui | Oui | Oui | Oui |
| Transferts internes | `internal-transfers:create/execute/cancel` | Oui | Oui | Non | Non | Non | Oui | Non | Non | Oui pour `create` seulement |
| Audit logs | `audit-logs:read` | Oui | Oui | Non | Non | Non | Non | Oui | Non | Oui |
| Rapports | `reports:read` | Oui | Oui | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| Rapports | `reports:create/update/delete/export` | Oui | Oui | Non | Oui | Non | Non | Non | Non | Non |
| API keys | `api-keys:read` | Oui | Oui | Non | Non | Non | Non | Oui | Non | Oui |
| API keys | `api-keys:create/update/delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Webhooks | `webhooks:read` | Oui | Oui | Non | Non | Non | Non | Oui | Non | Oui |
| Webhooks | `webhooks:create/update/delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Integrations | `integrations:read` | Oui | Oui | Non | Non | Non | Non | Oui | Non | Oui |
| Integrations | `integrations:create/update/delete` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Recherche | `search:read` | Oui | Oui | Non | Non | Non | Non | Oui | Non | Oui |
| Export | `data-export:read` | Oui | Oui | Non | Oui | Non | Non | Oui | Non | Oui |
| Export | `data-export:create/update/delete/export` | Oui | Oui | Non | Non | Non | Non | Non | Non | Non |
| Sync | `sync:write` | Oui | Oui | Oui | Oui | Oui | Oui | Non | Non | Oui |

## Notes par flux metier

### Receptions

Le module frontend "Receptions" consomme les endpoints `/api/receivings`, mais ces routes backend sont protegees par:

- `purchases:read` pour consulter les receptions attendues
- `purchases:receive` pour enregistrer une reception

Il n'existe pas de permission backend `receivings:*` dans l'etat courant.

### Utilisateurs

- `auth:read` permet de lister les utilisateurs visibles par l'acteur.
- `auth:manage` permet de creer, modifier, supprimer et reinitialiser les mots de passe selon les gardes service.
- Un acteur non plateforme ne peut pas gerer `SUPER_ADMIN`.
- La suppression de son propre compte est interdite.

### AUDITOR

`AUDITOR` doit rester lecture seule sur tous les flux, y compris:

- aucune creation/modification/suppression
- aucune reception d'achat
- aucune approbation ou attribution d'offre
- aucun `sync:write`

## Verification

Controles automatises actuels:

- `backend/tests/rbac.spec.js` verifie que `AUDITOR` est lecture seule.
- `backend/tests/rbac.spec.js` verifie que chaque permission declaree dans les routes est couverte par au moins un role.
- `backend/tests/rbac.spec.js` verifie que les routes metier ne sont pas protegees uniquement par authentification.
- `backend/tests/auth.service.spec.js` verifie le mapping `MANAGER -> ORG_ADMIN` a la creation utilisateur.

Commandes utiles:

```bash
npm --prefix backend test -- rbac auth.service
npm --prefix backend test
npm --prefix frontend run build
```
