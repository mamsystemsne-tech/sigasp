# Requalification locale et Vercel — 23 décembre 2026

## Preuves vérifiées

- Au debut de cet audit, `HEAD` et `origin/master` correspondaient au SHA
  `d67d5e751150affff4ffddfcc9531d365f5c05a9`.
- GitHub Actions run #11
  ([50045215478](https://github.com/mamsystemsne-tech/sigasp/actions/runs/50045215478))
  est terminé avec succès : 36 étapes réussies.
- Le projet Compose existant `sigasp-mvp-recovery` a été démarré en conservant
  son volume : PostgreSQL, API et Web sont `healthy` sur `55432`, `30010` et
  `30011` respectivement.
- `GET /api/v1/health` répond `status=ok`, base `up`; le Web répond HTTP 200.
  Le compte local configuré complète le login, `GET /auth/me` avec le rôle
  `ORG_ADMIN`, puis le logout.
- Aucun volume PostgreSQL n'a été supprimé ou réinitialisé. Aucun fichier de
  code ou de configuration secrète n'a été modifié pendant ce diagnostic.

## Défaut local reproductible

Un démarrage direct par `npm run dev` charge le profil standard `.env` et
n'importe pas `.env.mvp.local`. Dans la reproduction, l'API a tenté de joindre
PostgreSQL sur `127.0.0.1:5432`, qui n'écoutait pas, alors que la base MVP du
profil Docker était publiée sur `55432`. L'API a alors répondu 500 avec
`ECONNREFUSED`. Utiliser les instructions standard avec leur base sur `5432`,
ou démarrer le profil MVP via `npm run mvp:start` avec le nom Compose et les
ports de son volume existant. Le nom Compose ne doit pas être changé pour
contourner l'erreur, car il sélectionne un autre volume.

L'ancienne référence de support `7f2af87b-7b94-4358-a55b-ab6af9e54e3a` n'est
pas retrouvée dans les journaux disponibles. La reproduction démontre le même
type d'échec, mais ne prouve pas que cette ancienne requête avait la même cause.

## Gates Vercel

Le dépôt contient le runbook et les builds locaux Vercel sont documentés, mais
aucun déploiement Vercel n'est prouvé. Au contrôle du checkout et du poste :

- aucun `.vercel/project.json`, CLI `vercel`, variable process `VERCEL_TOKEN`
  ni fichier d'authentification CLI aux emplacements contrôlés;
- le navigateur n'est pas inspectable depuis cette session, car l'hôte
  d'accès navigateur est indisponible;
- aucun Preview ou projet de production n'est lié à ce checkout.

Les gates externes restent : accès à l'équipe Vercel et liaison des projets
Web/API, région/plan et domaines, PostgreSQL de production, environnements
Preview isolés, secrets runtime et migrator distincts, migrations protégées,
TLS/CORS, pooling et capacité, sauvegarde/restauration avec RPO/RTO, alerting,
rollback et responsabilités d'exploitation. Le résultat CI vert ne ferme pas
ces gates; production reste NO-GO.

## Portée documentaire

Cette requalification n'ajoute aucune route, migration, permission, table,
règle métier ou donnée. Le dictionnaire, l'ERD et OpenAPI ne changent pas.
README et profils d'environnement précisent la distinction entre `npm run dev`
et le profil Docker MVP.

## Correctif de build PostgreSQL - 23 decembre 2026

Le workflow GitHub Actions run #12, sur le commit documentaire `146e2ae`, a echoue a `Build hardened PostgreSQL image`. Le build local force sans cache a reproduit l'erreur : l'index Alpine courant ne contient plus BusyBox et `busybox-binsh` `1.37.0-r34` ni `krb5-libs` `1.22.4-r0`. `apk policy` a releve `1.37.0-r35` et `1.22.5-r0` comme versions disponibles. Le Dockerfile epingle maintenant ces versions; le build local force sans cache les installe avec succes. Le nouveau scan Trivy local n'est pas encore termine et la confirmation CI distante sur le commit correctif reste requise. Ne pas considerer le run #12 comme vert.
## Verdict final CI/image - 23 decembre 2026

Le correctif publie est `d8f2497aaab03f6f314ae8d3b10d9d417e1b2739`. GitHub Actions run #13 ([51404472119](https://github.com/mamsystemsne-tech/sigasp/actions/runs/51404472119)) est termine en succes : job `validate`, 36/36 etapes, aucun echec. Le build image PostgreSQL, Trivy, PostgreSQL integration, E2E reel et restauration passent. Le scan local Trivy 0.76.2 sur l'image Alpine 3.24.4 reconstruite sans cache rapporte 0 finding CRITICAL/HIGH avec `--ignore-unfixed`. Le run #12 reste un echec historique du a des pins Alpine devenus indisponibles; son correctif est verifie par le run #13. Le gate image est ferme pour ce SHA; les gates de deploiement Vercel restent ouvertes.

MFA Web release qualification - 23 December 2026: commit 9b525a07 is published on master. GitHub Actions run #18 (51419476379) completed successfully with 36/36 steps. Local evidence for the commit: Web unit 43/43; mock/browser E2E 48/48; API/Web build; check:no-ts; git diff --check. The two MFA Web interactions use the already documented API routes and do not change persistence or OpenAPI. CI does not run a real-browser PostgreSQL scenario specifically for MFA recovery. No Vercel deployment is implied: project linkage, account authorization, production database, production secrets, domains/TLS, and operations remain gates.

Local host MVP profile correction - 23 December 2026: bare `npm run dev` loads the standard root `.env` and attempts PostgreSQL `127.0.0.1:5432`. In the current Docker MVP project the host-published PostgreSQL port is `55432`, while no listener exists on 5432; an API health request reproducibly returned 500 with `ECONNREFUSED 127.0.0.1:5432`. Added `npm run dev:mvp:host`: it reads only non-secret port settings from the ignored `.env.mvp.local`, points the host API to the published PostgreSQL port, sets host Web CORS/API origins, and checks TCP reachability before starting. It never migrates, seeds, resets, or deletes data. Local verification: helper tests 2/2; `check:no-ts`; API/Web build; with the existing `sigasp-mvp-recovery` volume untouched, API health returned `ok/up`, Web returned 200, and a deliberately nonexistent login identity returned 401. This reproduces the same class of failure as the supplied support report but does not prove that old request ID had this cause; it was absent from retained container logs. CI run #19 passed before this host-profile change; a new run is required for the added test and script.

CI confirmation for host MVP dev fix - 23 December 2026: GitHub Actions run #20 (51423995570) for commit acc03c3d completed successfully. The `validate` job reports 37/37 steps successful, 0 failed and 0 skipped, including `Test local Docker MVP host profile`, API/Web image checks, unit and Playwright tests, PostgreSQL integration, real-browser PostgreSQL E2E, backup/restore and runtime privileges. The original support reference remains unmatched in retained logs; only the same 5432-versus-55432 failure mode has been reproduced with a new request ID. Vercel project/account access and production infrastructure gates remain open.