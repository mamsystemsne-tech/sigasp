# V2.8 — Rapport de certification et gate de release

Date : 18 novembre 2026

Décision : **NO-GO — release et certification production non approuvées**

## Résumé et périmètre

Le dépôt démontre un socle local vérifiable sur les migrations cibles et les
domaines actuellement livrés. Il ne démontre pas la préparation d'un
environnement de production. La branche locale est `master` et aucun remote
Git n'est configuré; les résultats d'une exécution CI distante ne sont donc pas
accessibles depuis ce checkout.

Cette décision NO-GO n'annule pas les validations locales réussies et
n'approuve aucun risque résiduel. Aucune migration historique n'a été exécutée.

## Matrice des preuves

| Gate | Résultat | Preuve / commande | Limite |
|---|---|---|---|
| Installation reproductible | Réussi | `npm ci`; 215 packages ajoutés, 217 audités, 0 vulnérabilité signalée | npm a signalé le postinstall `@scarf/scarf` non couvert par `allowScripts`; aucune approbation manuelle n'a été donnée |
| JavaScript et build | Réussi | `npm run check:no-ts`; `npm run build` : 95 fichiers JavaScript, 0 erreur | Contrôles locaux |
| Tests unitaires | Réussi | `npm run test:unit --workspace @sigasp/api -- --coverage` : 12 fichiers, 82 tests passés | Pas de seuil de couverture approuvé |
| Couverture | Mesurée, gate absente | 32,30 % statements; 33,22 % lignes; 33,54 % branches; 21,57 % fonctions | Mesure unit-only; exclut intégration PostgreSQL et E2E |
| Migrations PostgreSQL | Réussi | `npm run db:migrate --workspace @sigasp/api` : 23 migrations actives sur PostgreSQL 16 épinglé jetable | Base vierge locale, sans données de production |
| Intégration PostgreSQL/HTTP | Réussi | `npm run test:integration --workspace @sigasp/api` : 10 fichiers, 47 tests passés | Pas un test de charge ou une certification production |
| RLS / isolation tenant | Réussi pour le périmètre livré | Catalogue : 43/43 tables tenant-scoped ont RLS forcée et policy; tests inter-tenant par domaine; voir `apps/api/test/database.integration.spec.js` et les tests d'intégration Stock, Transferts, Workflow, Procurement, Lots, Finance, Offline et Auth | Les domaines non livrés et leurs tables sont exclus |
| RBAC et concurrence | Réussi pour les invariants testés | Tests HTTP/PostgreSQL couvrent permissions, attribution, mouvements, budgets, réception et rejeu concurrent | Couverture des parcours futurs non démontrée |
| Dépendances | Réussi au niveau npm | `npm audit --omit=dev` : 0 vulnérabilité; `npm ci` : 0 vulnérabilité rapportée | Ne remplace pas le scan des images ni une revue de code |
| Sauvegarde/restauration | Réussi sur base jetable | Dump custom restauré dans `sigasp_restore`; migrations de durcissement : 2; policies : 43; triggers d'audit : 2; runtime autorisé sur le catalogue tenant, refusé sur `knex_migrations` et sur `UPDATE tenants` | Aucune sauvegarde de production, chiffrement, rétention ou RPO/RTO exercé |
| Images, SBOM et scan Trivy | Non vérifié dans ce passage | `.github/workflows/ci.yml` configure BuildKit `--sbom=true`, vérifications des images et gate Trivy | Aucune exécution CI distante accessible; scan local actuel non exécuté. Les échecs de scans locaux antérieurs sont consignés dans `docs/security/SECURITY-BASELINE.md` |
| E2E inter-domaines | Bloqué | Aucun E2E Procurement→Stock dédié; voir `docs/testing/TEST-STRATEGY.md` | Contrat réception Stock/Lots bloqué par V23 |
| Observabilité / runbooks / rollback | Partiel | Procédures existantes : `docs/operations/POSTGRES-BACKUP-RESTORE.md` et `docs/operations/POSTGRES-ROLE-TRANSITION.md` | Aucun environnement cible, propriétaire opérationnel, exercice de restauration production ou rollback de release validé |

## Rapport sécurité

**Constats positifs prouvés :** zéro vulnérabilité signalée par les audits npm
exécutés; rôle runtime distinct et sans BYPASSRLS; 43 policies tenant-scoped
vérifiées; ACL runtime et triggers d'audit préservés après restauration
jetable; scénarios négatifs inter-tenant et RBAC exercés pour les domaines
livrés.

**Non vérifié :** vulnérabilités des images dans une exécution Trivy actuelle,
résultat du workflow CI distant, gestion/rotation effective des secrets en
production, contrôle d'identité hors bande, observabilité et alertes de
production. Ce rapport n'est pas une revue exhaustive de code à la recherche
de vulnérabilités.

Le warning npm `@scarf/scarf` concerne un script postinstall non couvert par
`allowScripts`. Il n'a pas reçu d'approbation manuelle; la politique de scripts
dépendances doit être clarifiée avant d'en faire une gate reproductible dans
les images et la CI.

## Test de restauration et procédures

Sur une base PostgreSQL 16 jetable, les 23 migrations actives ont été
appliquées, un dump custom a été produit puis restauré dans une base isolée.
Après restauration, les deux migrations de durcissement, les 43 policies RLS
et les deux triggers append-only d'audit ont été vérifiés. Le rôle runtime a
été autorisé à interroger `tenants`, mais refusé sur `knex_migrations` et
`UPDATE tenants`. Le conteneur et le volume temporaires ont été supprimés.

Les guides existants décrivent la sauvegarde/restauration et la transition des
rôles PostgreSQL. Ils ne constituent pas une procédure de déploiement
production approuvée : la cible, la fenêtre, les secrets, les sauvegardes,
l'observabilité et le rollback d'application doivent être définis par
environnement. Ne pas exécuter `down` sur un environnement partagé; privilégier
une correction forward-only selon les ADR.

## Décisions et risques résiduels

Aucun risque n'est déclaré accepté par ce rapport. Les points suivants
empêchent le GO :

1. Aucun environnement de certification/production ni remote CI n'est
   disponible dans ce checkout.
2. RPO/RTO, rétention, chiffrement et propriétaire opérationnel de sauvegarde
   ne sont pas approuvés; seul un test sur base vierge a été exécuté.
3. E2E réception Procurement→Stock/Lots et extensions métier V23–V27 attendent
   leurs décisions approuvées.
4. Aucun seuil de couverture n'est défini; le résultat de 32,30 % des
   statements est un indicateur initial unit-only, pas un critère d'acceptation.
5. Images, attestations SBOM courantes et scan Trivy ne sont pas vérifiés pour
   le checkout courant.
6. La politique de traitement des scripts postinstall de dépendances doit être
   décidée avant d'affirmer que l'installation CI est entièrement maîtrisée.

## Prochaine tâche V2.8

Identifier un environnement de certification autorisé et ses propriétaires;
faire approuver RPO/RTO, rétention, chiffrement, politique de scripts et seuil
de couverture; puis exécuter le workflow CI et les scans d'images sur le
checkout courant. Le GO reste conditionné aux décisions V23–V27 et à l'E2E
inter-domaines.
