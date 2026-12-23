# Requalification locale et Vercel — 23 décembre 2026

## Preuves vérifiées

- Le HEAD local et `origin/master` correspondent au SHA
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
