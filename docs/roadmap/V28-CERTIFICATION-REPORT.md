# V2.8 — Rapport de certification et gate de release

Date : 24 novembre 2026

Décision : **GO local/socle vérifié — NO-GO production**

Environnement de qualification retenu sous délégation : PostgreSQL 16 Docker
jetable local, API/migration dans des conteneurs isolés, sans données de
production. La décision GO ne s'étend pas à un environnement externe.

## Résumé et périmètre

Le dépôt démontre un socle local vérifiable sur les migrations cibles et les
domaines actuellement livrés. Il ne démontre pas la préparation d'un
environnement de production. La branche locale est `master` et aucun remote
Git n'est configuré; les résultats d'une exécution CI distante ne sont donc pas
accessibles depuis ce checkout.

Pour le MVP demandé, le périmètre visé comprend l'API backend livrée
(NestJS/Knex/PostgreSQL) et le workspace web livré, dont le shell Gull adapté
et les parcours de commandes/réceptions sur les contrats existants. Un E2E
navigateur contre NestJS/PostgreSQL jetables valide maintenant un scénario
borné de réception, le rejeu idempotent, le CORS local et un refus RBAC; les
tests mock séparés couvrent MFA, clavier/focus des dialogues et hiérarchie des
titrages Connexion/MFA. Cette preuve locale
n'établit ni la conformité du web en production ni la parité avec les
49 modules source.

Cette décision ne transforme pas un gate local en certification production
et n'approuve aucun risque résiduel. Aucune migration historique n'a été exécutée.

Après la reprise du 19 novembre 2026, la gate est redécoupée ainsi :

- **GO local/socle vérifié** : migrations actives, build, unitaires, intégrations
  PostgreSQL/HTTP, RLS du périmètre livré, ACL runtime, dump/restore jetable et
  E2E navigateur ciblé contre l'API réelle;
- **NO-GO image de release et production** : la gate Trivy échoue sur l'image
  PostgreSQL; aucun workflow CI distant n'est consultable, aucun exercice
  depuis une sauvegarde production, aucun RPO/RTO/rétention approuvé et aucune
  acceptation formelle des risques.

Vérification complémentaire le 19 novembre 2026 : la base Trivy de 134,84 MiB
a été téléchargée. Le scanner épinglé de la CI passe sur les images API et
migration construites depuis le checkout courant, mais la gate échoue sur
l'image PostgreSQL épinglée (1 Critical, 26 High dans `usr/local/bin/gosu`,
Go stdlib v1.24.6; versions corrigées disponibles). Le dépôt GitHub
`mamsystemsne-tech/sigasp` est vide selon l'API GitHub (0 workflow, 0 run,
endpoint commits en erreur « repository is empty »); aucun remote n'est
configuré localement. La CI distante ne peut donc pas être exécutée ni vérifiée.

Tentative de résolution le 20 novembre : le digest amont PostgreSQL 16.16
(`sha256:1d5b02d3a9941fbd52437db4107f8c52d6297dac553ca1e5c299ebb3756b4857`,
manifeste Linux/amd64 `sha256:9d9e487c1bd6413c52ccb3c02f46c8e37fa1e1d1a32a84519eb4e68d0ad1da30`)
n'a pas été téléchargé depuis Docker Hub, mirror.gcr.io ou public ECR
(`unexpected EOF`). Le 21 novembre, une nouvelle tentative Docker Hub s'est
interrompue sur une couche de 111 464 354 octets après 13 409 648 octets
(`short read`, `unexpected EOF`). L'analyse de sa source officielle montre que
ce build utilise `gosu` 1.20; la publication officielle de `gosu` 1.20 indique
une compilation avec Go 1.24.6. Ce n'est donc pas un correctif démontré pour
la version Go signalée. Le scan Trivy distant du candidat s'est aussi arrêté
au téléchargement de la base (4,30 MiB sur 135,49 MiB, `unexpected EOF`).
Aucun verdict Trivy n'est attribué au digest candidat et aucune référence
d'image n'a été modifiée. La gate release reste bloquée jusqu'à l'obtention
fiable de l'image candidate ou d'un autre artefact dont le scan complet passe.

Un rescannage du digest PostgreSQL actuellement épinglé a aussi été tenté le
21 novembre avec le scanner CI. Le miroir GCR n'a progressé qu'à 0,73 % avec
une ETA supérieure à 17 heures; GHCR a échoué avec `PROTOCOL_ERROR` après
environ 10 minutes, ECR public avec `unexpected EOF` après environ 14 minutes
et Docker Hub avec `unexpected EOF` après environ 15 minutes. Le 24 novembre,
le tag officiel `postgres:16-alpine` a été téléchargé au digest
`sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d`
(PostgreSQL 16.16); `gosu --version` confirme toujours la version 1.20
compilée avec Go 1.24.6. Le scanner CI épinglé (0.76.2) a ensuite été relancé
sur ce candidat : téléchargement GCR bloqué à 0 octet après 11 minutes, puis
tentative explicite `public.ecr.aws/aquasecurity/trivy-db:2` sans DB/cache
après 5 minutes. Ces essais ont été arrêtés avant analyse. Aucun rapport
nouveau n'a été produit. Le résultat complet du 19 novembre
(1 Critical, 26 High) demeure la dernière preuve; l'absence de rescannage
réussi ne l'annule pas et ne l'améliore pas.

## Matrice des preuves

| Gate | Résultat | Preuve / commande | Limite |
|---|---|---|---|
| Installation reproductible | Réussi | `npm ci` le 19 novembre 2026; 215 packages ajoutés, 217 audités, 0 vulnérabilité signalée | npm signale encore le postinstall `@scarf/scarf` non couvert par `allowScripts`; aucune approbation manuelle n'a été donnée |
| JavaScript et build | Réussi | Relancés le 21 novembre 2026 : `npm run check:no-ts`; `npm run build` : 96 fichiers JavaScript, 0 erreur | Contrôles locaux |
| Images API/migration | Build local vérifié | 21 novembre 2026, `docker buildx build --pull --sbom=true --load` depuis le checkout courant; API `sha256:2184d259…` et migration `sha256:ab684d7f…`, UID 65532; vérification Node/deps runtime et CLI Knex réussie | Ces nouveaux artefacts n'ont pas de résultat Trivy : le téléchargement de la DB a échoué depuis GCR/GHCR/ECR/Docker Hub. Les 0 High/Critical sont ceux des scans complets du 19 novembre sur les images alors construites; CI distante indisponible |
| Smoke image migration/API | Réussi sur le checkout courant | 21 novembre, image migration non-root a appliqué les 24 migrations sur PostgreSQL 16 jetable; image API UID 65532, read-only, capacités retirées, healthcheck `GET /api/v1/health` : 200, base `up` | Smoke local uniquement, sans exposition réseau externe, charge ni sauvegarde production |
| Tests unitaires | Réussi | `npm run test:unit` : 12 fichiers, 83 tests passés le 21 novembre 2026; mesure de couverture distincte du 19 novembre | Le plancher de couverture anti-régression est suivi séparément; mesure unit-only |
| Couverture | Gate anti-régression passée | Relancée le 21 novembre : 32,18 % statements, 33,08 % lignes, 33,44 % branches, 21,42 % fonctions sur 83 tests unitaires; les quatre planchers Vitest sont satisfaits | Seuil technique sous délégation, arrondi vers le bas de la baseline initiale; pas une cible de qualité métier; exclut intégration PostgreSQL et E2E |
| Accessibilité web ciblée | Réussi pour les invariants testés, revue complète ouverte | Le 24 novembre, `npm run test:e2e:web` passe 2/2; le navigateur audite les nœuds texte rendus, champs et placeholders des états visités, avec seuils 4,5:1 pour le texte courant et 3:1 pour le grand texte, ainsi que noms/états requis, focus initial/confinement Tab/Shift+Tab, retour après Échap et hiérarchie Connexion/MFA. L'audit exige au moins une mesure exploitable et échoue sur tout ratio mesuré sous le seuil | Les fonds image et opacités de groupe dont le rendu ne peut être calculé fiablement sont exclus; la couverture ne vaut pas revue exhaustive des contrastes, lecteur d'écran, WCAG complète ni audit visuel |
| CSP nonce et en-têtes web | Réussi en build local; validation cible ouverte | Le 24 novembre, build Next `ƒ (Dynamic)`; `npm run test:e2e:web` passe 2/2 sur standalone, nonce unique par réponse, propagé aux scripts, `connect-src` limité à l'API mock et zéro violation CSP. Image Docker testée en UID 65532/read-only/sans capacités et sans URL API runtime : page 200, login mock 200, zéro violation CSP. Smoke Chromium `next dev` : HTTP 200 sans violation (exceptions styles inline/`unsafe-eval` du dev seulement) | La CSP ne prouve pas l'absence de XSS; Trivy image web, charge SSR, politique CDN/reverse proxy, CORS/TLS cible et validation de production restent à faire |
| Migrations PostgreSQL | Réussi | `npm run test:integration` a appliqué les 24 migrations actives sur PostgreSQL 16 jetable; suite complète relancée le 21 novembre 2026 | Base vierge locale sans volume persistant; aucun `down` sur environnement persistant |
| Intégration PostgreSQL/HTTP | Réussi | `npm run test:integration` : 10 fichiers, 48 tests passés sur PostgreSQL 16 jetable le 21 novembre 2026 | Le parcours Procurement→Stock est service-level; pas un test de charge ou une certification production |
| E2E navigateur vers API réelle | Réussi sur le scénario ciblé | `npm run test:e2e:web:real` : 2 tests passés sur PostgreSQL 16 jetable après application explicite des 24 migrations; création de commande, CORS local, réception persistée/rejouée sans double mouvement Stock et refus UI/API pour `STOCK_VIEWER` | Données et comptes synthétiques; ne valide pas les origines, TLS, comptes/RBAC ni la configuration de production, l'accessibilité complète ou les autres parcours |
| RLS / isolation tenant | Réussi pour le périmètre livré | Catalogue : 43/43 tables tenant-scoped ont RLS forcée et policy; tests inter-tenant par domaine; voir `apps/api/test/database.integration.spec.js` et les tests d'intégration Stock, Transferts, Workflow, Procurement, Lots, Finance, Offline et Auth | Les domaines non livrés et leurs tables sont exclus |
| RBAC et concurrence | Réussi pour les invariants testés | Tests HTTP/PostgreSQL couvrent permissions, attribution, mouvements, budgets, réception et rejeu concurrent; l'E2E réel vérifie le refus d'un rôle viewer sans permission Procurement | Couverture des parcours futurs et RBAC exhaustif non démontrés |
| Dépendances | Réussi au niveau npm | `npm audit --audit-level=low` et `npm audit --omit=dev` : 0 vulnérabilité le 21 novembre; `npm ci` le 19 novembre : 0 vulnérabilité rapportée | Ne remplace pas le scan des images ni une revue de code; warning postinstall `@scarf/scarf` maintenu sans approbation |
| Sauvegarde/restauration | Réussi sur le schéma courant, environnement local | Les 21 et 25 novembre, dump custom restauré après les 24 migrations actives; 43 tables tenant avec RLS forcée, 2 triggers append-only; runtime autorisé sur `tenants`, refusé sur `knex_migrations` et `UPDATE tenants`; base et dump temporaires nettoyés | Aucun backup hors hôte/de production; chiffrement, rétention et RPO/RTO non exercés ou approuvés |
| Images, SBOM et scan Trivy | Échec de la gate PostgreSQL | Scanner épinglé par digest, base 134,84 MiB téléchargée le 19 novembre; API : 0 High/Critical; migration : 0 High/Critical; PostgreSQL épinglé `81e77a…` : 1 Critical et 26 High dans `gosu` (Go stdlib v1.24.6), corrigés disponibles | Le candidat officiel 16.16 (gosu 1.20, Go 1.24.6) n'a pas pu être téléchargé ni scanné; le rescannage du digest courant le 21 novembre n'a pas obtenu de base via GCR/GHCR/ECR/Docker Hub. Le résultat complet précédent reste la dernière preuve, et le digest courant échoue toujours. Le dépôt GitHub est vide (0 workflow/run) et aucun remote n'est configuré; CI distante non vérifiable |
| Parcours transversal Procurement→Stock/Lots | Réussi dans le périmètre ADR-0015 | `procurement.integration.spec.js` : approbation, attribution, réception partielle, mouvement Stock/Lot, rejeu et rollback; suite intégration : 10 fichiers/48 tests; E2E navigateur/API réel : 2 tests ciblés | Le service-level n'est pas un test de charge; l'E2E ne couvre pas tous les endpoints/RBAC; anciennes réceptions non réconciliées automatiquement |
| Observabilité / runbooks / rollback | Partiel | Procédures existantes : `docs/operations/POSTGRES-BACKUP-RESTORE.md` et `docs/operations/POSTGRES-ROLE-TRANSITION.md` | Aucun environnement cible, propriétaire opérationnel, exercice de restauration production ou rollback de release validé |

Le 24 novembre, `npm run check:no-ts`, `npm run build` (96 fichiers JS),
`npm run test:unit` (83/83), `npm run test:web` (7/7),
`npm run test:e2e:web` (2/2), `npm audit --audit-level=low` (0 vulnérabilité),
`npm run test:integration` (48/48) et `npm run test:e2e:web:real` (2/2) ont
été relancés et passent. Les suites PostgreSQL et E2E réelles ont utilisé un
conteneur PostgreSQL 16.16 jetable au digest ci-dessus, sans volume persistant;
aucune migration historique n'a été exécutée. `docker compose config --quiet`
a passé avec une clé MFA éphémère dans l'environnement du processus, mais le
`.env` local ne fournit pas `MFA_ENCRYPTION_KEY`; aucun service n'a été lancé
et aucun secret local n'a été modifié. Le scan des images reste bloqué avant
analyse, la CI distante reste indisponible, et aucun environnement cible ni
approbation RPO/RTO n'est fourni. Le GO demeure limité au socle local vérifié.

Le 25 novembre, Docker Desktop a été relancé après une interruption locale.
Le candidat web `sigasp-web:gate-20261125` a été construit sur le même
checkout et son identifiant est `sha256:843667b1605c4c6cdb79c4770a2e18317f3eb9b206ae84b01f944a43dc2bec3a`;
il utilise l'utilisateur 65532 et a répondu HTTP 200 sous racine read-only,
tmpfs dédiés, toutes capacités supprimées et `no-new-privileges`. Le scan
Trivy 0.76.2 via la base GHCR a été lancé sur ce candidat, mais aucun octet
DB exploitable n'est arrivé après 10 minutes; la commande a été arrêtée et
aucun verdict n'est revendiqué. GitHub Actions confirme aussi 0 workflow sur
`mamsystemsne-tech/sigasp`; aucune exécution distante n'est disponible.

Le même jour, les trois images applicatives de gate ont été construites avec
SBOM BuildKit : API `sha256:32836d41d5f5967900dc5fadd262d98766c4fe656d615789d2887e87f7da34ee`,
migration `sha256:f9fc055e4ced1649b8f184d97098fc0ea7888b3137f8c6f56a7388d5fffc6370`
et web `sha256:843667b1605c4c6cdb79c4770a2e18317f3eb9b206ae84b01f944a43dc2bec3a`;
les trois configurent l'utilisateur 65532. L'image migration a appliqué les
24 migrations sur PostgreSQL 16.16 jetable et l'image API a démarré ses
modules/routes dans le même environnement. Les pulls Trivy DB depuis GHCR
et public ECR sont restés bloqués avant transfert exploitable et ont été
arrêtés; les nouveaux digests n'ont donc aucun verdict CVE.

## Rapport sécurité

**Constats positifs prouvés :** zéro vulnérabilité signalée par les audits npm
exécutés; rôle runtime distinct et sans BYPASSRLS; 43 policies tenant-scoped
vérifiées; ACL runtime et triggers d'audit préservés après restauration
jetable; scénarios négatifs inter-tenant et RBAC exercés pour les domaines
livrés.

**Résultats Trivy :** les images API et migration construites et scannées le
19 novembre n'ont aucun finding High/Critical selon le filtre CI. Les nouvelles
images API/migration construites le 21 novembre n'ont pas été scannées, faute
de DB téléchargeable. L'image PostgreSQL épinglée présente au scan complet du
19 novembre 1 Critical et 26 High dans `gosu`, basé sur Go stdlib v1.24.6; le
scanner indique des versions corrigées disponibles. La gate globale échoue.

**Revue XSS statique locale (24 novembre) :** dans les composants Auth et
Procurement du MVP, aucune API de HTML brut, exécution dynamique ou navigation
vers une URL construite depuis une donnée API n'a été trouvée. Les valeurs API
affichées passent par des enfants React; les liens d'application sont constants,
les identifiants de commande sont encodés dans les URL API. Le collecteur CSP
des E2E ne lit `outerHTML` que pour tronquer un diagnostic. Cette vérification
statique et bornée ne constitue pas une revue XSS exhaustive; les autres
surfaces et l'environnement cible restent à évaluer.

**Non vérifié :** résultat d'un workflow CI distant (le dépôt GitHub est vide),
gestion/rotation effective des secrets en production, contrôle d'identité hors
bande, observabilité et alertes de production. Ce rapport n'est pas une revue
exhaustive de code à la recherche de vulnérabilités.

Le warning npm `@scarf/scarf` concerne un script postinstall non couvert par
`allowScripts`. Il n'a pas reçu d'approbation manuelle; la politique de scripts
dépendances doit être clarifiée avant d'en faire une gate reproductible dans
les images et la CI.

## Test de restauration et procédures

Sur un PostgreSQL 16 jetable, les 24 migrations actives ont été appliquées le
21 novembre; un dump custom a ensuite été produit et restauré dans la base
isolée `sigasp_restore`. Après restauration, les 43 tables tenant-scoped
avaient RLS forcée, les deux triggers append-only d'audit étaient présents,
et les privilèges du runtime ont été testés : lecture autorisée de `tenants`,
lecture interdite de `knex_migrations` et mutation interdite de `tenants`.
Le conteneur sans volume persistant a été supprimé. Cet exercice complète le
test antérieur sur la baseline V22 de 23 migrations; il ne prouve pas une
restauration de sauvegarde production.

Les guides existants décrivent la sauvegarde/restauration et la transition des
rôles PostgreSQL. Ils ne constituent pas une procédure de déploiement
production approuvée : la cible, la fenêtre, les secrets, les sauvegardes,
l'observabilité et le rollback d'application doivent être définis par
environnement. Ne pas exécuter `down` sur un environnement partagé; privilégier
une correction forward-only selon les ADR.

## Décisions et risques résiduels

Aucun risque n'est déclaré accepté par ce rapport. Les points suivants
empêchent le GO production :

1. Aucun environnement de certification/production n'est disponible; le dépôt
   GitHub déclaré est vide et aucun remote CI n'est accessible depuis ce checkout.
2. RPO/RTO, rétention, chiffrement et propriétaire opérationnel de sauvegarde
   ne sont pas approuvés; un dump/restore jetable couvre maintenant les
   24 migrations courantes, mais ne constitue pas un exercice de production.
3. Le parcours Procurement→Stock/Lots est livré sous ADR-0015 et un E2E
   navigateur/API réel couvre la réception bornée; le backfill des anciennes
   réceptions, les parcours HTTP/RBAC exhaustifs et les extensions métier
   V23–V27 hors de ce périmètre restent non livrés.
4. Le plancher de couverture adopté est une garde anti-régression basique
   uniquement; il ne démontre ni qualité fonctionnelle suffisante ni couverture
   de l'intégration PostgreSQL/E2E.
5. La gate Trivy échoue pour le digest PostgreSQL actuel (1 Critical, 26 High
   dans `gosu`); les scans API/migration passent. Le candidat PostgreSQL 16.16
   n'a pas été téléchargé ni scanné, malgré une nouvelle tentative le
   21 novembre; sa source amont utilise encore `gosu` compilé avec Go 1.24.6.
   Ni un digest différent ni une version PostgreSQL mineure plus récente ne
   prouvent à eux seuls la correction.
6. La politique de traitement des scripts postinstall de dépendances doit être
   décidée avant d'affirmer que l'installation CI est entièrement maîtrisée.

## Tentative de scan de l'image web — 24 novembre 2026

Le scan a été tenté sur une image temporaire `sigasp-web:csp-scan`, construite
avec l'origine API mock `http://127.0.0.1:3100/api/v1` et le scanner Trivy
épinglé par le workflow CI. Le téléchargement de la base officielle
`mirror.gcr.io/aquasec/trivy-db:2` s'est interrompu après 2,54 MiB sur
136,70 MiB (`unexpected EOF`); la commande Docker a retourné 125 avant
l'analyse. Aucun verdict CVE n'est attribué à cette image.

Après cette tentative, le tag canonique `sigasp-web:local` a été reconstruit
depuis le checkout avec l'URL locale documentée
`http://localhost:3000/api/v1` (image `sha256:26be7b5a17270ad59aa593651217efb9234c6e88d862dd533aa295c7d091f3bc`).
Sous UID 65532, racine read-only, capacités supprimées et
`no-new-privileges`, le conteneur répond HTTP 200; deux réponses portent des
nonces distincts, propagés aux scripts, avec `connect-src` limité à l'API
configurée, sans `unsafe-*` et avec `Cache-Control: no-store`. Ce tag canonique
n'a pas été analysé par Trivy. L'archive, l'image temporaire et le volume de
cache ont été supprimés; le conteneur de smoke a aussi été arrêté et supprimé.

## Lancement local isolé — 25 novembre 2026

Le projet Compose `sigasp-mvp-local`, configuré par un fichier local ignoré
par Git, tourne sur les ports 3000/3001/5432. Les conteneurs API, web et
PostgreSQL sont sains; le healthcheck API et la page web répondent HTTP 200.
Le header CSP est présent et son nonce correspond à celui injecté dans le HTML.
Les 24 migrations actives ont été appliquées explicitement sur le volume neuf
`sigasp-mvp-local_sigasp_pgdata`; l'ancien volume
`sigasp_nestjs_complete_v2_sigasp_pgdata` n'a pas été monté ni modifié.

Sur un conteneur PostgreSQL 16 temporaire sans volume, `npm run test:integration`
passe 48/48 (10 fichiers) et `npm run test:e2e:web:real` passe 2/2. Le même
checkout passe `npm run check:no-ts`, `npm run build`, `npm run test:unit`
(83/83), `npm run test:web` (7/7), `npm run test:e2e:web` (2/2) et
`npm audit --audit-level=low` (0 vulnérabilité signalée). Aucun compte
administrateur local a été créé le 27 novembre dans le tenant `SIGASP-DEV`.
Le compte `admin@sigasp.local` possède le rôle `ORG_ADMIN`, son login réel
réussit contre l'API isolée, et son mot de passe reste uniquement dans
`.env.mvp.local` ignoré par Git. Ce compte ne vaut pas pour la production.

Un dump custom de cette base a été restauré dans une base temporaire du même
PostgreSQL 16. Après restauration, 24 migrations, 43 tables tenant-scoped à
RLS forcée et les deux triggers append-only étaient présents. Le rôle runtime
pouvait lire `tenants`, mais pas `knex_migrations` ni modifier `tenants`. La
base d'exercice et le dump dans le `tmpfs` ont été supprimés. Cela ne valide
pas une sauvegarde hors hôte, chiffrée, rétentée, ni un RPO/RTO ou la production.

Une nouvelle tentative du scanner CI Trivy 0.76.2 sur le candidat PostgreSQL
officiel `sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d`
n'a téléchargé que 15,26 KiB sur 136,93 MiB après 331 secondes. Elle a été
arrêtée avant l'analyse, sans DB exploitable ni résultat CVE. Le digest
PostgreSQL Compose/CI n'a pas été modifié; la gate image de release reste
bloquée. Ce lancement local ne valide ni CI distante, ni TLS/CORS cible,
sauvegarde/RPO/RTO, compte initial ou production.

## Prochaine tâche V2.8

Rétablir l'accès fiable à au moins un registre de conteneurs et à une source
officielle de DB Trivy; scanner les images API/migration/web récentes et obtenir
une image PostgreSQL dont la provenance et le scan complet passent; ne modifier
le digest qu'après réussite Trivy et des tests PostgreSQL jetables. Rétablir
un dépôt GitHub non vide avec CI accessible, puis vérifier le workflow.
Identifier un environnement de certification autorisé et ses propriétaires;
faire approuver RPO/RTO, rétention, chiffrement, politique de scripts et seuil
de couverture. Compléter la validation des origines CORS/TLS, la CSP nonce et
la revue XSS dans l'environnement cible, l'accessibilité, et mesurer la charge
SSR/configurer le cache CDN sans réutiliser les nonces. Le GO production reste conditionné aux
gates backend et web, aux décisions V23–V27 non résolues dans le périmètre
choisi et aux contrôles HTTP/RBAC exhaustifs.
