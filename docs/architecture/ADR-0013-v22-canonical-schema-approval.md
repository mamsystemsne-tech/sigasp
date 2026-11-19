# ADR-0013 — Approbation du modèle canonique V22 existant

Statut : accepté avec périmètre limité, à la demande explicite du demandeur,
le 18 novembre 2026. Son identité organisationnelle et son mandat métier ne
sont pas vérifiables dans le dépôt.

## Contexte

La phase V22 avait établi le schéma réellement créé par les migrations Knex
cibles, mais attendait une décision pour le retenir comme modèle canonique.
L'audit PostgreSQL 16.15 sur base jetable a constaté 48 tables applicatives,
459 colonnes, 349 contraintes et 176 index. Les 43 tables tenant-scoped ont
une RLS forcée et une policy vérifiant `app.tenant_id`. Le dictionnaire et
l'ERD ont été rapprochés de ce schéma.

## Décision

- Le schéma créé par les 23 migrations actives est approuvé comme **baseline
  canonique V22 des objets effectivement livrés**.
- La décision porte sur le DDL observé et ses contraintes; elle ne crée aucune
  table, route, permission ou règle métier supplémentaire.
- Les seules garanties métier incluses sont celles explicitement encodées
  dans le schéma cible, les ADR acceptés et les comportements effectivement
  couverts par les tests existants.
- Les migrations historiques ne font pas partie de cette approbation. Elles
  restent des sources d'analyse et ne doivent pas être exécutées.
- Aucun domaine ou invariant déclaré « non livré » n'est réputé approuvé ou
  implémenté par cette décision.

## Hors périmètre explicite

Cette décision ne vaut pas :

- preuve de parité avec les 49 modules Fastify historiques;
- validation des besoins métier de chaque organisation ou utilisateur;
- approbation de tables ou comportements qui ne figurent pas dans les
  migrations actives;
- validation d'un schéma issu d'une base de production;
- certification sécurité, conformité ou préparation de release.

Les transferts avec stock en transit/réception différée, les budgets
Procurement, la triangulation, la réplication Offline générique et les autres
écarts documentés restent soumis à des décisions métier distinctes.

## Preuves

- [Audit du schéma V22](../database/SCHEMA-AUDIT-V22.md)
- [Catalogue physique PostgreSQL V22](../database/POSTGRES-SCHEMA-CATALOG-V22.md)
- [Dictionnaire de données](../database/DATA-DICTIONARY.md)
- [ERD des domaines portés](../uml/DOMAIN-ERD.mmd)
- PostgreSQL 16.15 jetable : 23 migrations actives appliquées; 47 tests
  PostgreSQL/HTTP passés; 43/43 tables tenant-scoped conformes à la vérification
  de catalogue RLS.

## Risques et suites

La demande constitue l'approbation du demandeur pour ce périmètre. Le dépôt ne
permet pas de vérifier que cette personne représente l'autorité métier
formellement habilitée; cette limite ne doit pas être présentée comme une
approbation organisationnelle certifiée.

Toute extension du modèle exige ses propres exigences tracées, décision
métier, migration forward-only, tests PostgreSQL et documentation. Aucun
rollback de schéma n'est prescrit par cet ADR; une future correction doit
supplanter cette baseline par une nouvelle décision et des migrations
additives.
