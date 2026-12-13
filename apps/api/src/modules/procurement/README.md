# Domaine Procurement

## Contrats HTTP

Toutes les routes sont sous `/api/v1` et exigent un access token.

`GET /procurement/suppliers` accepte `page`, `pageSize`, `search` (code, nom
ou e-mail) et `active=true|false`. Le répertoire Web réutilise cette lecture
sous `procurement:read`; il ne crée ni ne modifie de fournisseur.
`GET /procurement/receipts` accepte `page`, `pageSize` et un filtre facultatif
`purchaseOrderId`. L'historique Web transmet ces paramètres et reste en lecture
seule sous `procurement:receipts:read`.

| Méthode | Route | Permission |
|---|---|---|
| `POST` | `/procurement/suppliers` | `procurement:suppliers:create` |
| `GET` | `/procurement/suppliers` | `procurement:read` |
| `POST` | `/procurement/requests` | `procurement:requests:create` |
| `GET` | `/procurement/requests` | `procurement:read` |
| `GET` | `/procurement/requests/:id` | `procurement:read` |
| `POST` | `/procurement/requests/:id/quotes` | `procurement:quotes:create` |
| `GET` | `/procurement/requests/:id/quote-comparison` | `procurement:read` |
| `POST` | `/procurement/requests/:id/award` | `procurement:award` |
| `GET` | `/procurement/orders` | `procurement:orders:read` |
| `GET` | `/procurement/orders/:id` | `procurement:orders:read` |
| `POST` | `/procurement/orders/:id/receipts` | `procurement:receipts:create` |
| `GET` | `/procurement/receipts` | `procurement:receipts:read` |
| `POST` | `/procurement/invoices` | `procurement:invoices:create` |
| `GET` | `/procurement/invoices` | `procurement:invoices:read` |
| `GET` | `/procurement/invoices/:id` | `procurement:invoices:read` |
| `POST` | `/procurement/invoices/:id/accept-exception` | `procurement:invoices:exceptions:accept` |

Les seize opérations sont documentées dans OpenAPI avec sécurité Bearer,
permissions, paramètres UUID, filtres de pagination, schémas de requête et de
réponse et erreurs HTTP. Les quantités et prix restent des chaînes décimales;
les comparaisons de devis exposent aussi les totaux calculés par PostgreSQL.

L'écran Web consulte les demandes via `GET /procurement/requests` (filtre
statut/code/titre), leur détail via `GET /procurement/requests/:id` et les
offres via `GET /procurement/requests/:id/quote-comparison`, sous
`procurement:read`. Il affiche les chaînes décimales fournies par l'API sans
recalcul et ne dépose ni n'attribue d'offre.

## Invariants livrés

- Fournisseurs, demandes, lignes et offres sont isolés par tenant et protégés
  par RLS forcée. Chaque écriture métier multi-table utilise une transaction
  tenant-local unique et écrit son audit dans cette transaction.
- La création de demande et d'offre est idempotente et compare le payload au
  rejeu. Les quantités (`NUMERIC(18,3)`) et prix unitaires (`NUMERIC(18,4)`)
  sont reçus sous forme de chaînes décimales normalisées; les totaux de
  comparaison sont calculés dans PostgreSQL et renvoyés sans conversion
  flottante JavaScript.
- Une offre couvre exactement chaque ligne de la demande, conserve les mêmes
  devises et une seule offre par fournisseur/demande. Les lignes sont
  immuables après insertion.
- Une demande peut associer une définition Workflow de type
  `PURCHASE_REQUEST`. La création de l'instance et de la demande est atomique;
  l'attribution d'une offre exige que l'instance liée soit `approved`. Le
  verrouillage de la demande et de l'instance d'approbation sérialise les
  attributions concurrentes. L'offre gagnante passe à `awarded`, les autres
  offres soumises passent à `rejected`, et la demande devient terminale.
- L'approbation est facultative dans cet incrément. Sans définition associée,
  un utilisateur muni de `procurement:award` peut attribuer une offre.
- L'attribution crée atomiquement un bon de commande immuable et copie chaque
  ligne et prix de l'offre sélectionnée. Un contrôle différé PostgreSQL valide
  le statut gagnant, l'identité des lignes et le total arrondi à deux décimales.
- Les réceptions partielles sont idempotentes, auditées et sérialisées par
  verrouillage de la commande et de ses lignes. La somme reçue ne peut dépasser
  la quantité commandée, y compris par écriture SQL directe.
- Une facture est rapprochée par commande, devise, prix et quantités reçues
  non encore facturées. Chaque montant de ligne est arrondi à deux décimales
  sans flottant JavaScript. Un écart exige un workflow `SUPPLIER_INVOICE`;
  seule une instance approuvée permet son acceptation. Les contraintes
  PostgreSQL vérifient les totaux, les liens de workflow et l'état terminal.
- Les réceptions n'écrivent pas encore dans le stock ni dans la traçabilité
  Lots; le paiement de facture, les budgets Procurement, les invitations
  externes et les appels d'offres multi-lots ne sont pas livrés.

La migration cible `202611140007_procurement_matching.js` complète
`202611140004_procurement_core.js`. Les tables legacy `purchase_requests`,
`quotes` et leurs migrations archivées ne sont pas réutilisées ni exécutées.
