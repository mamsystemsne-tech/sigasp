# ADR-0017 — Packaging local du MVP web/API

Statut : adopté pour le packaging MVP; ne vaut pas autorisation ni certification de production.

## Contexte

SIGASP livre deux workspaces exécutables (NestJS/Knex et Next.js) et un
PostgreSQL Compose. Le web doit être disponible en développement et en image
standalone sans modifier les contrats API, le schéma ni le volume PostgreSQL.

## Décisions

- Conserver les ports API `3000`, web `3001` et PostgreSQL `5432`; les tests
  Playwright gardent leurs ports isolés `3100/3101`.
- `npm run dev` démarre les workspaces API et web ensemble. Les scripts
  `dev:api`, `dev:web`, `build:api`, `build:web` et les tests web restent
  invocables séparément.
- Construire le web avec `output: "standalone"` et tracer les dépendances
  depuis la racine monorepo. Les images runtime API, migration et web utilisent
  Node 22 distroless non-root; le service web est read-only et n'a qu'un `tmpfs`
  pour le cache Next.js.
- Utiliser les images locales `sigasp-api:local`,
  `sigasp-api-migrate:local` et `sigasp-web:local`. Compose publie les ports
  hôte sur `127.0.0.1` et garde le nom/projet et le volume PostgreSQL actuels.
- Intégrer `NEXT_PUBLIC_SIGASP_API_URL` au build du web, car le navigateur doit
  joindre l'API via une URL publique, et autoriser l'origine web dans
  `CORS_ORIGINS`. Cette URL n'est pas un secret.
- En `next dev` uniquement, utiliser `http://localhost:3000/api/v1` comme
  valeur de repli quand aucune URL n'est fournie; une URL explicite
  `NEXT_PUBLIC_SIGASP_API_URL` la remplace. Hors développement, l'URL reste
  obligatoire. Les fichiers d'environnement Next sont chargés depuis
  `apps/web`, pas depuis la racine du monorepo.
- Garder la migration Knex comme action explicite (`docker:migrate`), avant
  le démarrage API/web. `docker:up` ne modifie pas implicitement la base.
- Le ZIP local exclut les secrets `.env`, dépendances, caches, artefacts de
  release et fichiers de tests (`*.test.*`, `*.spec.*`); il inclut le code
  d'exécution des surfaces Web livrées.
- Réutiliser uniquement les éléments CSS Gull utiles au shell SIGASP
  (palette, Nunito déjà locale, focus et sélection) et les trois images
  effectivement référencées. Ne pas ajouter Tailwind ou recopier les styles,
  plugins, polices distantes et assets de composants non utilisés.

## Conséquences et limites

- Si un port hôte est modifié, `NEXT_PUBLIC_SIGASP_API_URL` et `CORS_ORIGINS`
  doivent être ajustés ensemble. Les ports Compose restent locaux; un reverse
  proxy TLS est requis pour l'exposition externe.
- Le défaut de développement n'est prévu que pour les ports API standard;
  fournir `NEXT_PUBLIC_SIGASP_API_URL` explicitement si l'API locale utilise
  un autre port ou une autre origine.
- Le web conserve l'image standalone, mais les pages sont maintenant rendues
  dynamiquement pour générer un nonce CSP par réponse. Le prérendu/ISR n'est
  plus utilisé; ne pas mettre en cache les réponses HTML nonce au CDN. Mesurer
  la charge SSR et définir la politique du reverse proxy avant exposition.
- Le changement ne modifie ni route, contrat OpenAPI, table, migration, rôle,
  permission ou donnée métier. Le dictionnaire et l'ERD restent inchangés.
- Le build local et le smoke test d'image peuvent valider le packaging, mais
  n'attestent pas l'intégration navigateur/API réelle, la CI distante, le scan
  Trivy, l'accessibilité complète, la restauration de production ni un GO
  production.
- La mise à jour des dépendances reste dans les plages majeures déjà déclarées;
  NestJS 12, dotenv 18 et Lucide 1 restent hors de cette décision.

## Addendum - actualisation Distroless (15 decembre 2026)
Apres trois CVE HIGH Debian corrigees trouvees sur le digest Distroless precedent par Trivy, les images runtime API et Web ainsi que l'image de migration utilisent un digest Distroless nodejs22-debian13 plus recent (epingle par SHA256). Qualification: build Docker local reussi; la CI doit confirmer l'absence de findings CRITICAL/HIGH avant release.
## Addendum - correctifs PostgreSQL Trivy (15 decembre 2026)
Le run CI `5995c17` a confirme zero finding HIGH/CRITICAL sur API, migrator et Web, puis a signale 7 HIGH dans l'image PostgreSQL Alpine. Le Dockerfile epingle BusyBox `1.37.0-r32` et OpenSSL `3.5.10-r0` (plus `libxml2=2.13.9-r5`). Le build local n'a pas abouti a cause de l'acces bloque aux depots Alpine depuis BuildKit; le scan et les tests CI de suivi restent requis.

## Addendum - compatibilite de restauration CI (15 decembre 2026)
Le run `c012c47` a echoue a la restauration car les binaires PostgreSQL installes sur le runner generaient un parametre `transaction_timeout` non pris en charge par PostgreSQL 16. Le workflow appelle desormais `pg_dump`, `createdb` et `pg_restore` dans le conteneur PostgreSQL epingle. Le changement preserve la base isolee de restauration et les assertions existantes; CI requise avant validation.

## Addendum - build local PostgreSQL isolé (16 décembre 2026)
Le build avait été attribué à tort à un blocage réseau. Le dépôt Alpine est joignable depuis Docker; l’échec venait du pin BusyBox `1.37.0-r32`, absent de l’index courant, et de son sous-paquet `busybox-binsh` resté en `r31` dans l’image de base. L’index Alpine consulté le 16 décembre propose BusyBox et busybox-binsh `1.37.0-r34`. Ces deux versions, OpenSSL `3.5.10-r0` et libxml2 `2.13.9-r5` s’installent ensemble dans une construction locale réussie. Un lancement Compose isolé a appliqué les 26 migrations et validé les healthchecks et l’authentification. Le scan Trivy et la CI distante de ce nouvel état restent requis; cela ne modifie pas le NO-GO production.

## Addendum - profils .env actifs (17 decembre 2026)
Les parametres racine, Compose MVP et Next.js sont decrits dans [ENVIRONMENT-PROFILES](../operations/ENVIRONMENT-PROFILES.md). La normalisation porte sur le regroupement des cles et les exemples; les valeurs privees ont ete conservees, notamment celles liees au volume PostgreSQL historique. Les fichiers d'archives conservent leur contrat.


Local host MVP profile correction - 23 December 2026: bare `npm run dev` loads the standard root `.env` and attempts PostgreSQL `127.0.0.1:5432`. In the current Docker MVP project the host-published PostgreSQL port is `55432`, while no listener exists on 5432; an API health request reproducibly returned 500 with `ECONNREFUSED 127.0.0.1:5432`. Added `npm run dev:mvp:host`: it reads only non-secret port settings from the ignored `.env.mvp.local`, points the host API to the published PostgreSQL port, sets host Web CORS/API origins, and checks TCP reachability before starting. It never migrates, seeds, resets, or deletes data. Local verification: helper tests 2/2; `check:no-ts`; API/Web build; with the existing `sigasp-mvp-recovery` volume untouched, API health returned `ok/up`, Web returned 200, and a deliberately nonexistent login identity returned 401. This reproduces the same class of failure as the supplied support report but does not prove that old request ID had this cause; it was absent from retained container logs. CI run #19 passed before this host-profile change; a new run is required for the added test and script.

CI confirmation for host MVP dev fix - 23 December 2026: GitHub Actions run #20 (51423995570) for commit acc03c3d completed successfully. The `validate` job reports 37/37 steps successful, 0 failed and 0 skipped, including `Test local Docker MVP host profile`, API/Web image checks, unit and Playwright tests, PostgreSQL integration, real-browser PostgreSQL E2E, backup/restore and runtime privileges. The original support reference remains unmatched in retained logs; only the same 5432-versus-55432 failure mode has been reproduced with a new request ID. Vercel project/account access and production infrastructure gates remain open.