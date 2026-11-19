# Domaine Lots

## Contrats HTTP

Toutes les routes sont sous `/api/v1` et exigent un access token.

| Méthode | Route | Permission |
|---|---|---|
| `POST` | `/lots` | `lots:create` |
| `GET` | `/lots` | `lots:read` |
| `GET` | `/lots/:lotId/balance` | `lots:read` |
| `POST` | `/lots/:lotId/recall` | `lots:recall` |

Les quatre opérations sont décrites dans OpenAPI avec sécurité Bearer,
permissions, filtres paginés, paramètres UUID, schémas d'entrée/sortie et
erreurs HTTP. Les réponses de création et de rappel conservent leurs clés
`snake_case`; les listes et soldes suivent les clés `camelCase` actuelles.

`POST /lots` reçoit `productId`, `lotNumber`, `idempotencyKey` et des dates
ISO `manufacturedOn` / `expiresOn` facultatives. Les numéros sont normalisés
en majuscules et uniques pour un produit dans le tenant. Les produits doivent
être configurés `lotTrackingEnabled`; `expiryTrackingEnabled` implique ce
paramètre et exige une date d'expiration. Les indicateurs sont configurés à la
création du produit et ne peuvent pas changer après les mouvements, lots ou
lignes de transfert.

`GET /lots` filtre par produit, état (`active` / `recalled`) et date
d'expiration maximale; chaque résultat inclut le solde courant total `onHand`.
`GET /lots/:lotId/balance?locationId=...` renvoie un solde agrégé global ou
localisé.

Le rappel est irréversible et exige un motif. Répéter le même rappel avec le
même motif renvoie le lot sans second audit; un autre motif répond
`409 LOT_ALREADY_RECALLED`. Les lots restent consultables après expiration ou
rappel, mais aucun mouvement ni transfert ne peut les utiliser. Les lignes de
transfert peuvent contenir plusieurs lots du même produit, avec une seule ligne
par couple produit/lot.

La migration `202611140005_lot_traceability.js` ajoute les indicateurs produit,
les lots, les références facultatives du ledger historique, les permissions,
les FK composites, la RLS forcée et les gardes PostgreSQL contre les lots
invalides, expirés, rappelés ou supprimés. Les créations et rappels propagent
une transaction tenant-scoped unique et écrivent leur audit dans cette
transaction.

L'interface d'administration des paramètres de suivi produit, les rappels par
workflow, les notifications, l'historique de chaîne du froid et la traçabilité
des réceptions fournisseurs restent à intégrer.
