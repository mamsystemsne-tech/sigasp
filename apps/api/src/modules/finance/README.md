# Finance

Finance fournit un plan comptable minimal, des budgets par compte de charge,
des écritures double-entry et un cycle de paiement avec contre-écriture. Toutes
les lectures et écritures applicatives passent par `TransactionService` avec le
contexte `app.tenant_id`; les tables Finance appliquent la RLS forcée.

## Routes

Préfixe : `/api/v1/finance`. Toutes les routes exigent un access token.

| Méthode | Route | Permission |
|---|---|---|
| `POST` | `/accounts` | `finance:accounts:create` |
| `GET` | `/accounts` | `finance:accounts:read` |
| `POST` | `/budgets` | `finance:budgets:create` |
| `GET` | `/budgets` | `finance:budgets:read` |
| `POST` | `/journals` | `finance:journals:create` |
| `GET` | `/journals` | `finance:journals:read` |
| `GET` | `/journals/:id` | `finance:journals:read` |
| `POST` | `/payments` | `finance:payments:create` |
| `GET` | `/payments` | `finance:payments:read` |
| `GET` | `/payments/:id` | `finance:payments:read` |
| `POST` | `/payments/:id/reverse` | `finance:payments:reverse` |

Les onze opérations sont décrites dans OpenAPI avec sécurité Bearer,
permissions, filtres paginés, paramètres UUID, schémas de requête/réponse et
erreurs HTTP. Les montants sont des chaînes décimales à deux chiffres; les
réponses d'écriture incluent `tenant_id`, contrairement aux listes.

`FINANCE_MANAGER` dispose des permissions Finance de lecture et d'écriture;
`FINANCE_VIEWER` dispose seulement des permissions `*:read`. `ORG_ADMIN`
reçoit toutes les permissions Finance.

## Contrats de commande

Les montants API sont des chaînes décimales, avec au plus deux décimales; les
réponses PostgreSQL conservent cette précision sous forme de chaînes.

Créer un compte :

```json
{ "code": "CASH", "name": "Caisse principale", "accountType": "asset" }
```

Les types de compte sont `asset`, `liability`, `equity`, `revenue` et `expense`.
Les comptes sont immuables après création; un même code rejoué avec la même
définition retourne le compte existant.

Créer un budget :

```json
{
  "code": "OFFICE-2026",
  "name": "Fournitures 2026",
  "accountId": "uuid",
  "periodStart": "2026-01-01",
  "periodEnd": "2026-12-31",
  "amount": "15000.00"
}
```

Un budget porte sur un compte `expense`; ses périodes ne peuvent se chevaucher
pour ce compte. La consommation est l'agrégat net débit-crédit des lignes
comptabilisées qui référencent le budget. PostgreSQL sérialise les publications
sur le budget et refuse tout dépassement. Les budgets et leurs montants sont
immuables.

Publier une écriture :

```json
{
  "transactionDate": "2026-11-14",
  "currency": "EUR",
  "description": "Facture fournisseur",
  "idempotencyKey": "journal-2026-0001",
  "lines": [
    { "accountId": "uuid-charge", "budgetId": "uuid-budget", "debit": "125.50" },
    { "accountId": "uuid-fournisseur", "credit": "125.50" }
  ]
}
```

Chaque ligne porte un débit ou un crédit, jamais les deux; les totaux doivent
être égaux et positifs. Les journaux sont créés comme brouillons dans la
transaction puis publiés seulement si PostgreSQL confirme l'équilibre. Un
trigger différé interdit qu'un brouillon survive au commit. L'idempotence
rejoue uniquement le même auteur et le même contenu canonique.

Créer un paiement :

```json
{
  "direction": "outgoing",
  "paidOn": "2026-11-14",
  "currency": "EUR",
  "amount": "125.50",
  "description": "Règlement facture fournisseur",
  "reference": "FAC-2026-0001",
  "cashAccountId": "uuid-caisse",
  "counterAccountId": "uuid-charge-ou-dette",
  "budgetId": "uuid-budget",
  "idempotencyKey": "payment-2026-0001"
}
```

`outgoing` débite le compte de charge/dette et crédite la trésorerie;
`incoming` débite la trésorerie et crédite un compte de produit/créance. Un
paiement est comptabilisé atomiquement avec son écriture et ne peut pas être
modifié ou supprimé. L'annulation exige une raison, une date et une nouvelle
clé d'idempotence; elle crée une écriture exactement inverse et passe le
paiement à `reversed`. Le paiement d'origine demeure consultable et audité.

## Garanties et limites

- Clés étrangères composites, RLS forcée, isolation tenant et audit métier
  transactionnel.
- Les lignes et comptes ne peuvent pas être modifiés/supprimés. Les budgets ne
  peuvent pas être modifiés/supprimés. Une annulation est une contre-écriture.
- `NUMERIC(18,2)` fixe; une devise par écriture/paiement. Pas de conversion FX,
  arrondi multi-devises, rapprochement bancaire, clôture comptable ou
  intégration facture/fournisseur.
- Les budgets ne sont pas encore reliés aux demandes/commandes Procurement.
- Cette tranche ne constitue ni une validation métier comptable complète ni
  une certification production.

## Validation

`npm run test:unit --workspace @sigasp/api` et
`npm run test:integration --workspace @sigasp/api` couvrent précision
décimale, équilibre DB, RLS, audit, idempotence, budgets, dépassement concurrent,
contre-écritures et RBAC HTTP. Les tests PostgreSQL requièrent
`RUN_PG_INTEGRATION=true` et la base de test dédiée.
