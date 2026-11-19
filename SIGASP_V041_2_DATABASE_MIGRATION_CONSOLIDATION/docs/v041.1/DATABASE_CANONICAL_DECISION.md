# V041.1 — Décision modèle DB canonique

## Décision
Le modèle PostgreSQL structuré par schémas est retenu comme **modèle logique canonique** :

- `ref`
- `org`
- `sec`
- `procurement`
- `inventory`
- `finance`
- `audit`

## Conséquence
Les migrations Knex, repositories, services, tests et E2E doivent converger vers ce modèle.

## Modèles historiques
Les modèles `users`, `purchase_requests`, `inventory_layers`, etc. et le modèle `app_user`, `purchase_request`, `stock_layer`, etc. sont classés **legacy/historical** tant qu'ils ne sont pas explicitement migrés.

## Interdiction
Aucune nouvelle table métier publique parallèle ne doit être ajoutée sans décision d'architecture documentée.
