# Domaine Workflow

## Contrats HTTP

| Méthode | Route | Permission |
|---|---|---|
| `POST` | `/api/v1/workflows/definitions` | `workflow:create` |
| `GET` | `/api/v1/workflows/definitions` | `workflow:read` |
| `GET` | `/api/v1/workflows/overdue` | `workflow:read` |
| `POST` | `/api/v1/workflows/instances` | `workflow:create` |
| `GET` | `/api/v1/workflows/instances/:id` | `workflow:read` |
| `POST` | `/api/v1/workflows/instances/:id/transitions` | `workflow:transition` et permission de la transition |
| `POST` | `/api/v1/workflows/instances/:id/assignments` | `workflow:assign` |
| `POST` | `/api/v1/workflows/instances/:id/assignments/delegate` | `workflow:delegate` et responsable courant ou gestionnaire |

Les huit opérations sont décrites dans OpenAPI avec leurs schémas de requête
et de réponse, les paramètres UUID, les codes d'erreur documentés et la sécurité
Bearer. Le test d'intégration vérifie le contrat généré, dont les corps stricts
de délégation et le plafond de la liste des retards.

Une définition décrit un `subjectType`, un `initialState` et un graphe de
transitions. Chaque arête configure une permission existante; les définitions
et leurs transitions sont immuables après création. Une instance est unique
par tenant/définition/ressource et démarre dans l'état initial. Une transition
est acceptée uniquement si l'arête existe et que l'acteur possède la permission
requise. La séparation des tâches interdit par défaut au créateur d'effectuer
la transition; une définition peut explicitement la désactiver.
Les instances `STOCK_TRANSFER` et `PURCHASE_REQUEST` ne peuvent être créées que
par leur commande métier, afin que l'association et l'action soient atomiques.

Les instances et transitions sont tenant-scoped et idempotentes. Les actions
sont append-only; l'état, l'action et l'événement `audit_logs` sont écrits dans
la même transaction RLS tenant-local. Le verrou de l'instance sérialise les
décisions concurrentes; une reprise identique renvoie l'état courant sans
ajouter d'action ni d'audit.

Un gestionnaire peut affecter ou réaffecter un utilisateur actif qui détient
une permission sur au moins une transition sortante de l'état courant. Le
responsable affecté doté de `workflow:delegate` peut déléguer cette étape à un
autre utilisateur éligible.
Une affectation active est limitée à l'état et à la version de l'instance;
seul son titulaire peut alors effectuer la transition. Les instances sans
affectation conservent le contrôle par permission existant. Les événements
d'affectation/délégation sont idempotents, append-only et audités dans la
transaction; leur chaîne de remplacement est contrainte par PostgreSQL.
Les commandes prennent `assigneeUserId`, `reason` et `idempotencyKey`; la
lecture d'instance expose l'historique `assignments` et `currentAssignment`.
La commande d'affectation accepte aussi `dueAt`, une date ISO 8601 avec fuseau
horaire. Omettre ce champ conserve l'échéance existante; `null` la supprime.
Une nouvelle affectation sans date n'a pas d'échéance. Une délégation conserve
toujours l'échéance de l'affectation remplacée.
Le contrat OpenAPI indique que `dueAt` est facultatif/null à l'affectation et
absent du corps strict de délégation; cette dernière conserve l'échéance.

`GET /workflows/overdue` retourne au plus 100 affectations courantes dont
l'échéance est passée et dont l'état possède encore une transition sortante.
La détection se fait à la lecture; aucun ordonnanceur ni notification
automatique n'est configuré. Chaque résultat expose l'instance et la
définition, le sujet, l'état/version, le responsable courant et `dueAt`; le
contrat OpenAPI documente la forme et le plafond.

Les transferts internes peuvent associer une définition à la création. Leur
exécution exige alors que chaque instance liée soit à l'état `approved`.
Procurement pourra réutiliser le même contrat avec `subjectType` adapté.

Les migrations sont `202611170003_workflow_assignments.js` et
`202611170004_workflow_assignment_deadlines.js`. Voir aussi
[ADR-0011](../../../../../docs/architecture/ADR-0011-workflow-assignment-delegation.md)
et [ADR-0012](../../../../../docs/architecture/ADR-0012-workflow-deadlines.md).
