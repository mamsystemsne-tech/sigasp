# SIGASP — suivi de qualification de production

Date : 26 novembre 2026  
Décision : **NO-GO release et production maintenu**

## Portée de cette reprise

Cette passe vérifie le checkout de travail existant et les gates techniques
accessibles localement. Elle ne déploie rien et n'altère ni base persistante,
ni secrets de l'environnement local. Le checkout contient déjà un grand nombre
de modifications staged/unstaged; elles ont été préservées. Il ne possède aucun
remote Git configuré.

Le MVP métier demeure celui du statut exécutif : API NestJS/Knex/PostgreSQL et
web Next.js pour connexion/MFA, consultation des commandes Procurement et
création de réceptions partielles sur les contrats existants. Cela ne prouve
pas la parité avec les 49 modules historiques.

## Résultats exécutés

| Contrôle | Résultat observé | Limite |
|---|---|---|
| `npm.cmd run check:no-ts` | Réussi, aucun TypeScript/TSX | Checkout local |
| `npm.cmd run build` | Réussi, 96 fichiers JavaScript; build Next dynamique | Checkout local, pas de build image de release |
| `npm.cmd run test:unit` | 83/83 passés, 12 fichiers | Unitaire seulement |
| `npm.cmd run test:web` | 7/7 passés | N'inclut pas le navigateur |
| `npm.cmd audit --audit-level=low` | 0 vulnérabilité signalée | Ne couvre pas les images conteneur |
| `npm.cmd run test:e2e:web` | Les deux scénarios affichent `ok` | Le runner ne rend pas la main après les scénarios sur cet hôte Windows; interruption manuelle, code 1. Gate non réussie |
| Trivy sur PostgreSQL 16.16 | Le téléchargement de la DB Trivy a fini et l'analyse s'est exécutée; code retour 1 avec au moins un finding High/Critical | Résumé détaillé non conservé par l'exécution; aucun nombre de CVE n'est revendiqué |

Commande Trivy utilisée : scanner épinglé par digest du workflow CI, mode
`vuln`, sévérités `CRITICAL,HIGH`, `--ignore-unfixed`, sur l'archive locale de
l'image officielle PostgreSQL 16.16 Alpine. Le digest observé est
`sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d`.
L'exécution directe dans l'image confirme `gosu 1.20 (go1.24.6 on linux/amd64)`.
Ce digest n'est pas un correctif démontré; le digest Compose/CI n'a pas été
changé et le gate reste fermé.

Les intégrations PostgreSQL et l'E2E web réel n'ont pas été relancés durant
cette passe. Le rapport V2.8 contient leurs derniers résultats documentés,
datés, qui ne sont pas de nouvelles exécutions du 26 novembre.

## Modifications de cette reprise

Aucun code applicatif, migration, table, endpoint, contrat OpenAPI, dictionnaire,
ERD ou décision métier n'a été modifié. Les fichiers de référence déjà
modifiés dans l'arbre de travail ont été laissés intacts. Ce rapport et les
ajouts au statut/backlog consignent les preuves fraîches et les limites.

## Gates restantes avant production

1. Obtenir une image PostgreSQL dont la provenance est contrôlée et dont le
   scan Trivy complet passe; rejouer ensuite les migrations et tests
   PostgreSQL sur une base jetable avant de modifier le digest.
2. Obtenir une exécution CI distante réussie des tests, images et scans.
3. Rendre accessible le dépôt distant non vide/les workflows CI et définir le
   mode de revue et de promotion des images.
4. Déclarer l'environnement cible, les comptes et les responsables; exercer le
   déploiement, la restauration et le rollback dans cet environnement.
5. Faire approuver le chiffrement/rétention des sauvegardes, RPO/RTO, secrets et
   rotations, origines CORS/TLS, CSP/XSS, observabilité et alertes.
6. Confirmer le périmètre métier du MVP et les règles encore ouvertes avant
   d'ajouter les fonctionnalités V23–V27 hors de ce périmètre.

Le statut reste **socle local partiellement revalidé — release non qualifiée —
production NO-GO**.

## Requalification après correction — 26 novembre 2026

Les résultats E2E mock cités plus haut sont supersédés : la commande standard `npm.cmd run test:e2e:web` s'est terminée avec code 0 et 2/2 scénarios réussis. Le candidat PostgreSQL construit depuis le digest officiel épinglé retire `gosu` (aucun binaire Go résiduel dans l'image) et installe explicitement `libxml2=2.13.9-r5`.

| Contrôle | Résultat |
|---|---|
| Trivy, digest officiel initial, `CRITICAL,HIGH --ignore-unfixed` | Échec, 27 findings : 1 CRITICAL + 26 HIGH |
| Trivy, candidat après suppression `gosu` | 1 HIGH restante : `libxml2 2.13.9-r2`, CVE-2026-86144 (corrigée en `2.13.9-r3`) |
| Trivy, image finale `libxml2=2.13.9-r5` | 0 finding CRITICAL/HIGH; rapport JSON conservé temporairement hors Git |
| Qualification de l'image finale épinglée | 48/48 tests PostgreSQL d'intégration et 2/2 E2E API/PostgreSQL réels passés; conteneur supprimé après essai |
| Revalidation locale | `check:no-ts` réussi (96 fichiers JS); build réussi; unitaires 83/83; web 7/7; `docker compose config --quiet` réussi avec variables jetables |

Une configuration de production de travail a été ajoutée : `docker/postgres/Dockerfile`, Compose construit `sigasp-postgres:local`, et CI construit/scanne `sigasp-postgres:ci` avant de démarrer la base durcie. Le service CI est lancé comme conteneur après le scan, attend une requête SQL réussie avant de provisionner les rôles, puis est supprimé en fin de job. L'image finale construite depuis le Dockerfile du dépôt a été scannée (0 HIGH/CRITICAL), fonctionne sous UID 70, ne contient ni `gosu` ni `su-exec`, et installe explicitement `libxml2=2.13.9-r5`. Les 48 tests d'intégration PostgreSQL et 2 E2E réels ont passé sur cette image finale.

Le code de retour global CI distante n'est pas disponible dans ce checkout (aucun remote Git); la modification du workflow doit être exécutée par une vraie CI avant promotion. Les gates d'environnement cible, sauvegarde/RPO/RTO, TLS/CORS/CSP, secrets/rotation, observabilité et approbations métier restent ouvertes. Statut : **candidat local qualifié, release et production encore NO-GO**.

## Qualification finale des images et migrations — 26 novembre 2026

Les quatre images CI finales reconstruites et scannées avec Trivy passent le filtre `CRITICAL,HIGH --ignore-unfixed` à zéro finding. Une qualification intégrée sur un réseau Docker isolé et une base PostgreSQL jetable a ensuite démarré l'image PostgreSQL durcie, appliqué les 24 migrations avec l'image migrator, puis démarré l'image API sous restrictions et reçu HTTP 200 sur `/api/v1/health`. Les conteneurs et le réseau temporaires ont été supprimés. Aucun environnement ou volume de données préexistant n'a été utilisé.

Un premier essai du script d'audit avait fourni `DATABASE_USER=sigasp_migrator` à la migration; la migration 009 a alors révoqué les droits de ce même rôle sur la table de suivi Knex et l'application s'est arrêtée. Le script a été corrigé pour fournir le rôle applicatif via `DATABASE_USER` et le rôle de connexion via `MIGRATION_DATABASE_USER`, comme le fait le workflow CI. La reprise complète a passé. Ce défaut était dans le harnais temporaire d'audit, pas dans le code applicatif ni le workflow.

`git diff --check` passe (avertissements de conversion LF/CRLF seulement). Actionlint passe sans findings après correction SC2034. Le résultat reste **production NO-GO** jusqu'à une exécution CI distante réussie et la fermeture des gates d'environnement, opérations et approbations métier décrites ci-dessus.

## Correction de la readiness CI PostgreSQL — 27 novembre 2026

La revue du workflow a identifié une course dans le health gate DB : un `SELECT 1` unique pouvait répondre sur le postmaster temporaire lancé par l'entrypoint officiel pendant `initdb`, avant l'arrêt de ce serveur et le démarrage du postmaster final. Le workflow attend maintenant une première réponse SQL, laisse 5 secondes à l'initialisation pour se stabiliser et exige une seconde réponse réussie; l'étape de provisioning ajoute `ON_ERROR_STOP=1` afin qu'une erreur SQL ne soit pas masquée. Les mots de passe fixes de test ont aussi été remplacés par des credentials aléatoires distincts par run, masqués dans les logs et propagés par `GITHUB_ENV`.

Contrôles de la correction : actionlint `1.7.12` sur `.github/workflows/ci.yml` (code 0, aucun finding); replay local du démarrage DB isolé avec les mêmes restrictions Docker (PostgreSQL 16.16 SQL-ready après deux probes); replay de l'ordre CI complet (base fraîche, provisioning des rôles par `create-application-roles.sql`, 24 migrations avec l'image migrator finale, API finale HTTP 200). Conteneurs, réseau et volume anonyme jetables supprimés. `git diff --check` passe avec les avertissements LF/CRLF du checkout.

Au contrôle initial, `package.json` déclarait `https://github.com/mamsystemsne-tech/sigasp.git`, le test `git ls-remote ... HEAD` retournait code 0 sans référence et aucun remote local n'était configuré. Après confirmation de l'URL, `origin` a été configuré; `git ls-remote --heads origin` reste sans branche. Aucun push n'a été fait. Environnement cible renseigné : Docker/VM; hôte/OS, domaine, certificats, réseau et responsables opérationnels restent à préciser. La production reste **NO-GO**.

Mise à jour après confirmation de l'URL : `origin` local pointe maintenant vers le dépôt fourni; `git ls-remote --heads origin` code 0 sans branche. Aucun push ni commit n'a été effectué. L'audit local a trouvé un `.env` suivi par Git et un `JWT_ACCESS_SECRET` non-placeholder présent dans `HEAD` et dans le fichier de travail (valeur non affichée). Les règles `.gitignore` mal formées ont été séparées en motifs valides; `.env` est retiré de l'index mais conservé localement, et sa clé JWT a été renouvelée avec 32 octets aléatoires. Le stack local actif utilise `.env.mvp.local`, donc il n'a pas été redémarré et sa base n'a pas été touchée. La clé ancienne subsiste dans l'historique Git local; aucun rewrite n'a été effectué. Avant toute publication, il faudra décider de purger l'historique (réécriture destructive) ou d'utiliser une nouvelle histoire propre, et confirmer ce choix.

## Requalification des images de production — 26 novembre 2026

Une première analyse Trivy des images CI a trouvé une HIGH corrigeable dans chacune des images API, migration et web : `libzstd1 1.5.7+dfsg-1`, CVE-2026-124851; PostgreSQL personnalisé n'en avait pas. La version corrigée disponible était `1.5.7+dfsg-1+deb13u1`. Le digest Distroless épinglé jusque-là (`sha256:39c66687298417dbf3ff2fb8b6012c20554494e16414ef7afd07b9abbb45b501`) datait de Debian 13.7. Le digest officiel actuel de `nodejs22-debian13:nonroot` (`sha256:c73ddeb03e1dc2d579aa111c83d6699c6b8b487e35c0c631d4a3a20229fc25ee`) utilise Debian 13.8 et passe le filtre Trivy. La disponibilité de la variante Node.js 22 Debian 13 nonroot est documentée par le [projet Distroless](https://github.com/GoogleContainerTools/distroless#what-images-are-available).

Les Dockerfiles API et web ont été mis à jour vers ce digest. Résultats sur les images finales reconstruites avec `--pull --sbom=true --load` :

| Image | Résultat Trivy `CRITICAL,HIGH --ignore-unfixed` |
|---|---|
| `sigasp-api:ci` | 0 |
| `sigasp-api-migrate:ci` | 0 |
| `sigasp-web:ci` | 0 |
| `sigasp-postgres:ci` | 0 |

Les smokes finaux confirment les UID nonroot `65532` pour API, migration et web; les modules Knex/pg/Nest chargent; Vitest est absent des images runtime; la CLI Knex répond; le web standalone et son optimiseur d'images répondent HTTP 200 sous conteneur read-only, sans capabilities et avec `no-new-privileges`.

Les contrôles réexécutés sur le checkout courant passent : `check:no-ts` (96 fichiers JS), build Next/API, unitaires 83/83, web 7/7, E2E mock 2/2, intégration PostgreSQL 48/48, E2E PostgreSQL réels 2/2, audit npm 0 vulnérabilité, `docker compose config --quiet`, parsing YAML CI et actionlint 0 erreur. Actionlint a d'abord exposé trois avertissements ShellCheck SC2034 sur les variables de boucle de readiness; elles ont été remplacées par `_`, puis actionlint est passé.

La CI distante demeure non vérifiable : `git remote -v` est vide. La release reste **NO-GO** tant que le workflow modifié n'a pas tourné sur le dépôt distant et que l'environnement de production, les sauvegardes/restaurations et RPO/RTO, la gestion des secrets, les domaines/CORS/TLS, la validation CSP/XSS, l'observabilité et les décisions métier de périmètre n'ont pas été définis et approuvés. Aucun changement de migration, schéma, route API ou contrat OpenAPI n'a été effectué par cette passe.

### Verification complementaire du workflow — 27 novembre 2026

Apres modification des identifiants CI pour employer `node:crypto`, le workflow `.github/workflows/ci.yml` passe a nouveau `actionlint 1.7.12` dans l'image `rhysd/actionlint` (code 0). Simulation du bloc Node exact : les trois credentials distincts de 256 bits sont ecrits sous les noms attendus dans GITHUB_ENV; la sortie de test est supprimee. `git diff --check` passe. Cette validation statique et la simulation ne remplacent pas le run GitHub Actions, toujours impossible sans branche distante publiee.

### Verification ciblee de l'historique des secrets — 27 novembre 2026

Audit en lecture seule de `git log --all -- .env` : deux revisions historiques de `.env` ont ete examinees en comparant les noms/valeurs aux placeholders de `.env.example`; seules les cles ont ete emises, jamais les valeurs. `JWT_ACCESS_SECRET` est non-placeholder dans l'historique. Ce controle est limite au chemin `.env` et ne constitue pas un scan exhaustif de tous les objets Git. La suppression de cette valeur de l'historique reste a decider avant publication; aucune reecriture n'a ete faite.

### Requalification complete du checkout — 27 novembre 2026

Environnement : Windows PowerShell, Node local, Docker Desktop; la stack persistante `sigasp-mvp-local` est restee saine et n'a pas ete utilisee par les tests PostgreSQL. `npm run check:no-ts` reussit (aucun TypeScript/TSX; build API controle 96 fichiers JavaScript); `npm audit --audit-level=low` signale 0 vulnerabilite; `actionlint 1.7.12` valide `.github/workflows/ci.yml`; `npm run build` reussit API et Next.js; `npm run test:unit` 83/83; `npm run test:web` 7/7; `npm run test:e2e:web` 2/2.

Le premier `npm run test:integration` sans `RUN_PG_INTEGRATION=true` a produit 48 tests ignores : ce resultat n'est pas compte comme succes. La relance avec le flag actif a utilise un PostgreSQL `sigasp-postgres:ci` jetable, des roles bootstrap/runtime/migrator distincts et n'a pas touche la base de la stack locale : 10 fichiers, 48 tests passes, 0 ignores. L'E2E navigateur/API reel a ensuite utilise une base jetable `sigasp_e2e` avec les 24 migrations : 2/2 passes. Conteneur de test supprime; la stack locale est restee healthy. `git diff --check` reussit (avertissements LF/CRLF uniquement).

Ces controles ne valident pas la CI GitHub distante (origin sans branche), la purge du JWT present dans deux revisions historiques de `.env`, ni l'exploitation de production. Le GO reste NO-GO jusqu'a traitement des secrets d'historique, branche/CI distante, details et responsables Docker/VM, domaine/TLS/CORS, restauration/RPO/RTO, observabilite, rollback et arbitrages metier.

### Contrat de configuration Compose — 27 novembre 2026

`docker compose --env-file .env.example config --quiet` retourne 0 : le modele Compose est syntaxiquement complet avec les placeholders du modele. Cela ne valide aucun secret ni demarrage de production. Dans le checkout local, le fichier `.env` historique conserve hors index ne contient pas `MFA_ENCRYPTION_KEY`; `docker compose config --quiet` sans `--env-file` echoue donc comme attendu sur cette variable obligatoire. L'exploitation doit fournir un fichier/env injection complet avec une cle MFA base64url aleatoire de 32 octets et des secrets distincts/non-placeholder; ne pas lancer la production avec les valeurs `CHANGE_ME` de l'exemple.

Controle Git additionnel — 27 novembre 2026 : `git diff --cached --check` et `git diff --check` retournent tous deux code 0; aucune anomalie whitespace detectee dans les changements indexees ou non indexees.

### Packaging et topologie de la cible — gates derives du Compose/CI — 27 novembre 2026

- Le workflow construit et scanne des tags locaux `:ci`; il ne publie pas d'images vers un registre. Compose reconstruit des tags mutables `:local`. Avant un deploiement reproductible, choisir le registre, le namespace, les tags immuables/digests, la retention/SBOM et le processus de promotion des quatre images.
- Les ports Compose DB/API/web sont publies uniquement sur `127.0.0.1`. Un reverse proxy TLS doit tourner sur l'hote VM ou une decision explicite doit adapter le reseau; la topologie et les ports externes ne sont pas configures ici. L'URL web `NEXT_PUBLIC_SIGASP_API_URL` est integree au build et `CORS_ORIGINS` doit contenir l'origine navigateur exacte.
- L'image migrator est un profil/outillage et la migration doit etre executee explicitement avant l'API/web. La base est en `DATABASE_SSL=false`, valable uniquement pour la topologie locale composee; une base distante impose une decision TLS/configuration.
- Le volume PostgreSQL est persistant. Les variables de bootstrap/initdb ne reinitialisent pas automatiquement les roles d'un volume existant; toute transition de credentials suit `docs/operations/POSTGRES-ROLE-TRANSITION.md` et une sauvegarde validee.

Ces points sont des constats du Compose et du workflow, pas des decisions d'architecture de production. Ils restent a approuver avec l'equipe d'exploitation avant ouverture reseau ou reutilisation d'un volume existant.

### Scan Gitleaks de l'historique complet — 27 novembre 2026

Gitleaks 8.30.1 (ghcr.io/gitleaks/gitleaks:v8.30.1, digest sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f) a rapporte 33 commits scannes (~129 MB) et 6 findings generic-api-key. Le graphe Git courant contient 2 commits atteignables depuis refs/heads/master et 65 depuis toutes les refs; le chiffre 33 du scanner ne prouve donc pas une couverture exhaustive des refs. Deux findings .env (ligne 16) sont confirmes: c01e9aef4e248d96e99f7005b1dcd322a79ae5d3 (master) et cafe98417320b7d01093ba34dbd05de554a6ee32 (snapshot refs/agents). Les quatre autres sont une fixture encode/decode base32 et sa copie archivee, revue comme donnee de test et non credential. Rapport redacted supprime; valeurs jamais conservees.

Conclusion securite : avant publication, supprimer `.env` de toutes les revisions affectees par une strategie de re-ecriture approuvee et renouveler la cle dans tout environnement qui aurait pu l'utiliser. Les fixtures de test identifiees ne justifient pas une modification fonctionnelle. Aucun rewrite ni push n'a ete effectue.

### Scan Gitleaks des fichiers de traçabilité et de CI — reprise du 27 novembre 2026

Avec Gitleaks 8.30.1 et `--redact`, l'analyse fichier ciblée des répertoires `docs/` (~809,6 Ko), `.github/` (~83,5 Ko) et `.env.example` (857 octets) termine code 0, zéro finding. Ce résultat couvre les seuls chemins explicitement passés au scanner; il ne vaut pas scan complet du working tree, notamment du `.env` local non suivi.

### Dry-run de purge en miroir temporaire — 27 novembre 2026

Une simulation git filter-branch a ete effectuee uniquement dans un miroir temporaire cree sous %TEMP%, puis supprime. Le miroir contenait 65 commits atteignables sur toutes les refs; la branche utilisateur master en contenait 2, et les autres refs comprennent des snapshots refs/agents/* et refs/codex/*. Apres retrait du root .env sur toutes les refs du miroir, le tree courant conserve tous les chemins hors .env, aucun objet .env ne reste atteignable, et Gitleaks redacted ne trouve plus de .env (quatre fixtures test restantes). Le checkout principal et ses refs n ont pas ete modifies.

Attention pour l'execution reelle : ne pas appliquer `--all` dans le checkout partage, car cela inclurait les refs internes `refs/agents/*` et `refs/codex/*`. Une purge autorisee doit etre preparee sur les refs utilisateurs destinees a publication (`master`, tags a confirmer) ou dans un clone de publication dedie. Ce dry-run valide la methode, mais ne vaut pas autorisation de reecriture ni scan exhaustif de tous les objets non atteignables.

### Premier run GitHub Actions distant — 1er décembre 2026

Le run [CI #46545247392](https://github.com/mamsystemsne-tech/sigasp/actions/runs/46545247392),
sur `master` commit `20d2f8fcd639cc3b8eac5e3c6452597cac091424`, a terminé
en échec. Installations, builds API/migrator/web, smokes et scan Trivy des
quatre images ont réussi; le nettoyage a échoué avec `Permission denied` sur
`$RUNNER_TEMP/trivy-cache` (`fanal` et `db/trivy.db` créés par le conteneur
Trivy root). Les tests ultérieurs ont été ignorés, pas réussis. Le correctif
local remplace le `rm -rf` ordinaire par `sudo rm -rf --` sur ce chemin précis;
actionlint passe localement, mais le correctif n'est pas poussé et exige un
nouveau run pour être qualifié à distance.

Le commit `env-restore` supprime `.env` de l'arbre courant; `git ls-files`
confirme qu'il n'est pas suivi dans le checkout actuel. `.env` local demeure
ignoré et `.env.mvp.local` n'est pas référencé par ce commit. Aucun contenu de
ces fichiers ni du commit n'a été récupéré. Les anciennes révisions contiennent
toutefois le JWT non-placeholder déjà signalé; ce credential historique doit
être révoqué. Aucune réécriture d'historique ni force-push n'a été exécuté.

### Indicateurs de focus Web — 1er décembre 2026

Une vérification navigateur de la page locale a mesuré le contour clavier
global `#65a30d` à 2,91:1 sur le canevas `#f7f8fa`, sous 3:1. Le champ de
recherche supprimait son outline sans indicateur de remplacement. Le token
global a été assombri à `#4d7c0f` et le champ utilise désormais un anneau inset
sur `:focus-within`. Le test Playwright vérifie le contour global sur le canevas
et l'anneau de recherche sur le panneau. Le lot suivant expose les erreurs
avec `role="alert"` et les succès avec `role="status"`, sans live region
explicite redondant; l'E2E vérifie leurs rôles au DOM. `npm run test:e2e:web`
passe 3/3, `npm run test:web` passe 7/7, `npm run check:no-ts` et
`git diff --check` passent. La couverture reste partielle et ne remplace ni
revue WCAG complète ni test lecteur d'écran.

### Requalification PostgreSQL jetable — 27 novembre 2026

La suite `npm run test:integration` a ete relancee apres les controles front-end sur `sigasp-postgres:ci`, dans un conteneur sans volume persistant, publie uniquement sur `127.0.0.1:55439`. Le controle de readiness a exige deux reponses SQL separees de cinq secondes; les roles bootstrap/runtime/migrator ont ete provisionnes avec des secrets aleatoires temporaires. Resultat : 10 fichiers, 48 tests passes, 0 echec. Le conteneur `--rm` a ete arrete et supprime; le fichier temporaire de credentials a ete supprime. Aucun volume Compose persistant n'a ete monte.

Le meme checkout a passe `npm run check:no-ts` (96 fichiers JS), `npm audit --audit-level=low` (0 vulnerabilite), `npm run test:unit` (83/83), `npm run test:web` (7/7), `npm run test:e2e:web` (2/2) et `npm run build` (API et web). Un premier build concurrent aux E2E s'est termine avec le verrou Next.js; le build a ete relance apres la fin des E2E et a passe. `git diff --check` et `git diff --cached --check` passent, avec avertissements de normalisation LF/CRLF seulement. Ces controles locaux ne ferment pas la CI GitHub distante ni les gates de production deja enumeres.

Le scan complementaire Gitleaks `dir --redact` de la copie de revue a parcouru environ 50,63 Mo et retourne exactement un finding `generic-api-key`, dans `apps/api/test/auth.service.spec.js:101`. La revue du code et [RFC 6238, Appendix B](https://www.rfc-editor.org/rfc/rfc6238.html) confirme qu'il s'agit du vecteur TOTP public du test, pas d'un secret d'application. Le finding n'est pas masque par une allowlist; le scan de fichiers exclut `.git` et ne remplace pas le scan d'historique. Rapport redacted supprime.

### Qualification E2E mock Windows — 1er décembre 2026

`npm run test:e2e:web` s'est terminé naturellement avec le code retour 0 sous
Windows PowerShell; Playwright indique 2 tests passés, 0 échoué et 0 ignoré.
Les processus restants après la commande ont été identifiés comme le daemon de
l'environnement IDE, non comme des serveurs Playwright. La fermeture locale
de cette gate ne remplace pas un run CI distant.

### Scan local des images CI — 1er décembre 2026

Avec Trivy 0.76.2 épinglé par digest
`sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb`,
les images locales exactes utilisées par la CI ont été exportées puis scannées
avec `--scanners vuln --severity CRITICAL,HIGH --ignore-unfixed`. Les quatre
scans ont terminé avec le code 0 et aucun finding dans ces sévérités :

| Image locale | Digest Docker | Code |
|---|---|---:|
| `sigasp-api:ci` | `sha256:84d7a8834e12f0e7651ca0242bc335a4902aaf9fb8bb800ad70dbd5be5cd7ae7` | 0 |
| `sigasp-api-migrate:ci` | `sha256:e81b035be9efb7623beb57fba76496eaff9607c47b60fa3a20fba9e3f49604ed` | 0 |
| `sigasp-web:ci` | `sha256:fceea14b1d83130edf653917368658cf82afbd2b1ae9c4043eeb545f486b2b17` | 0 |
| `sigasp-postgres:ci` | `sha256:bf3019ebcd414781056966eee19f66a6b64e67bd450707cd917341602bac0f87` | 0 |

La DB Trivy a été téléchargée et l'analyse PostgreSQL a reconnu Alpine
3.24.4. Les archives et le cache temporaires ont été supprimés. Ceci qualifie
les tags CI locaux au moment du scan; aucun push, changement de digest,
exécution GitHub Actions distante ou GO production n'en découle. Le scan
historique de l'image amont officielle PostgreSQL ne doit pas être confondu
avec celui de l'image personnalisée `sigasp-postgres:ci`.

## Requalification locale - 13 decembre 2026
Mise a jour depuis le statut historique: le depot distant `origin` existe et pointe sur GitHub, mais aucune CI distante sur les changements locaux actuels n'a ete executee. Les suites locales apres les modules Web et Offline batch: build, check:no-ts, API unit 85/85, Web 41/41, E2E mock 47/47, PostgreSQL integration 50/50, navigateur/API/PostgreSQL reel 16/16 sur environnement jetable, audit npm 0 et diff check passent. Ces elements ne changent pas l'etat NO-GO release/production: autorite de la VM, DNS/TLS/proxy, secrets de production distincts et rotation des secrets historiques, restauration de sauvegarde/RPO/RTO, alerting/observabilite, rollback et approbation operationnelle ne sont pas prouves dans ce workspace.
## Gate Trivy - suivi 15 decembre 2026
Le run GitHub Actions du commit eebbcfce a echoue au scan Trivy apres avoir passe builds et smoke image; les controles PostgreSQL suivants etaient ignores. Le scan local de reproduction sur l'ancienne image API a trouve trois findings HIGH corrigibles dans glibc/OpenSSL (CVE-2026-136270, CVE-2026-107494, CVE-2026-124709). Les Dockerfiles API et Web sont mis a jour avec le digest Distroless `sha256:985b7a195968208e02e7af9713e0941b395b71a0cc861f218991076a73a28533`; compose build local a reussi. Le cache Trivy est volumineux et son telechargement local demeure trop lent pour produire un verdict; l'etat reste non verifie jusqu'au run CI sur le nouveau commit.
## Gate PostgreSQL Trivy - 15 decembre 2026
Le run GitHub Actions du commit `5995c17` a passe les scans API/migrator/Web apres actualisation du digest Distroless, puis echoue au scan PostgreSQL: 7 findings HIGH, 0 CRITICAL. Les paquets signales incluent BusyBox `1.37.0-r31` (CVE-2026-140044, corrige en r32) et OpenSSL Alpine `3.5.9-r0` (CVE-2026-107494 et CVE-2026-124709, corrige en 3.5.10-r0). `docker/postgres/Dockerfile` epingle ces paquets corrigees ainsi que `libxml2=2.13.9-r5`. La construction locale de cette image n'a pas pu terminer: acces aux depots Alpine dans BuildKit bloque; le pull d'une autre image PostgreSQL a egalement ete interrompu. Cette correction n'est donc pas encore qualifiee localement ni en CI. La suite CI apres Trivy a ete ignoree; le verdict de securite complet et le statut release restent NO-GO.

## Restore gate CI - 15 decembre 2026
Le run `c012c47` a passe Trivy, unitaires, Web/Playwright, migrations, integration PostgreSQL (50 tests) et E2E reel (16 tests), puis echoue sur `pg_restore`: le client du runner a genere `SET transaction_timeout`, non reconnu par PostgreSQL 16. Le workflow a ete modifie pour executer `pg_dump`, `createdb` et `pg_restore` dans le conteneur serveur PostgreSQL epingle; validation CI en attente.

Run `9462615`: dump PG16 et restauration du dump en base isolee passent. L'etape a ensuite echoue aux requetes d'assertion `psql` du runner faute de `PGPASSWORD` exporte. Correctif ajoute; CI doit confirmer assertions de migrations/RLS/audit et privileges runtime.

## CI distante verte - 15 decembre 2026
Le run GitHub Actions `49664197171` sur `67a420e46317e0d38ed1c4416c396699f2a3db62` est termine avec succès. Toutes les étapes du workflow sont vertes, dont Trivy (CRITICAL/HIGH), builds/smokes, JS-only, suites unitaires/Web/Playwright, migrations, intégration PostgreSQL, E2E réel, dump/restauration isolée et vérification des privilèges runtime. Les essais précédents ont successivement corrigé les paquets Alpine vulnérables, aligné `pg_dump/pg_restore` sur PostgreSQL 16 et exporté le secret de bootstrap aux assertions `psql`. Ce résultat valide le pipeline sur runner GitHub et les scénarios jetables; il ne qualifie pas un hôte de production. NO-GO de mise en production maintenu jusqu'à preuves VM, DNS/TLS/proxy, secrets distincts et rotation des secrets historiques, test de restauration/RPO/RTO cible, monitoring/alerting, rollback et approbation opérationnelle.

## Qualification environnement local - 16 décembre 2026
Le diagnostic précédent attribuait le build PostgreSQL à l’accès réseau Alpine. Le test depuis Windows et un conteneur a confirmé que le dépôt répond; l’erreur réelle était une incompatibilité du pin BusyBox `r32` avec les paquets de l’image de base et l’absence de cette version dans l’index courant. Le Dockerfile épingle maintenant `busybox=1.37.0-r34` et `busybox-binsh=1.37.0-r34`, disponibles ensemble dans l’index du 16 décembre, en plus d’OpenSSL `3.5.10-r0` et libxml2 `2.13.9-r5`. Build de l’image PostgreSQL réussi; environnement `sigasp-mvp-recovery` isolé, 26 migrations, seed, création administrateur, services healthy, health API database up, web HTTP 200, login/`/auth/me`/logout réussis. Build monorepo, `check:no-ts` et unitaires 85/85 réussis. Le volume Compose préexistant n’a pas été modifié. Trivy sur l’image révisée, CI distante, intégration complète et gates VM/production restent à valider.


## Updated production target - 17 December 2026
The user changed the production target from Docker/VM to Vercel. ADR-0018 and docs/operations/VERCEL-DEPLOYMENT.md define two Vercel projects (Next.js Web and NestJS API) and retain external PostgreSQL. No Vercel account/project is linked from this checkout. Git branch availability, cloud PostgreSQL/provider/region, production secrets, domains/TLS/CORS, protected Knex migration job, backup/restore/RPO/RTO, plan/cost, observability, and release ownership remain open. Production remains NO-GO.


## Etat revalide - 17 decembre 2026
Le depot distant origin expose master au meme SHA publie que HEAD local: 5d3b4d68f59e6da3e777cf7532c4a389680a92a4. Le run CI GitHub #9 echoue sur Scan production images for high and critical vulnerabilities; les logs authentifies precisent krb5-libs 1.22.3-r0 et CVE-2026-137717 (HIGH), corrige en 1.22.4-r0 dans le Dockerfile PostgreSQL. Build local reussi; nouveau CI requis. Le build, les tests unit/Web/E2E mock et l'integration PostgreSQL locale sont verts mais ne compensent pas ce gate bloque. Le projet Vercel, PostgreSQL production et les valeurs de configuration ne sont pas disponibles dans ce checkout. La decision reste NO-GO.


Requalification CI - 17 decembre 2026: le run GitHub #10 sur 91624c690b4e46d1fb029ee851b28da81ae436e4 est vert 36/36 etapes, incluant Trivy, tests, migrations, PostgreSQL, E2E reel et restauration. Le finding krb5 CVE-2026-137717 est corrige en 1.22.4-r0. La readiness production reste NO-GO tant que Vercel, DB/secrets/domaines, sauvegarde restore/RPO/RTO, supervision et ownership ne sont pas qualifies.
