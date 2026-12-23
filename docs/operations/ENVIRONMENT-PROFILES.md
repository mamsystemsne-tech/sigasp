# Profils de configuration .env

## Fichiers actifs

- Racine `.env.example`: modele versionne pour SIGASP au niveau du monorepo. Il ne contient aucun secret actif; ses cles sont groupees par runtime, publication, PostgreSQL, authentification et protections HTTP.
- Racine `.env`: configuration locale privee, ignoree par Git. Elle conserve ses identifiants et ports existants. Ne pas la remplacer lorsqu'un volume PostgreSQL persistant est associe.
- Racine `.env.mvp.local`: profil prive lu explicitement par `scripts/start-mvp.ps1`. Il correspond au Compose isole et peut contenir les identifiants de l'administrateur local. Son mot de passe reste hors des exemples, logs et depots.
- `apps/web/.env.example`: variable requise par le workspace Next.js lance separement; la copier en `apps/web/.env.local`. Next.js ne charge pas le fichier racine du monorepo.

## Differences intentionnelles

`npm run dev` charge le profil standard `.env` et attend PostgreSQL sur les
ports/hotes de ce profil; il ne charge pas `.env.mvp.local`. Pour ce dernier,
utiliser `scripts/start-mvp.ps1` ou `npm run mvp:start` avec le nom du projet
Compose qui possede deja son volume. Sur le profil de qualification observe le
23 decembre 2026, le projet est `sigasp-mvp-recovery` (API `30010`, Web `30011`,
PostgreSQL `55432`). Le nom du projet identifie le volume PostgreSQL; ne pas le
remplacer par `sigasp-mvp-local` sans procedure explicite de transition.

Les hotes et ports ne doivent pas etre identiques entre les profils. Le processus API sur l'hote utilise l'adresse de la base publiee sur l'hote; les conteneurs Compose communiquent via le nom `db`. `NEXT_PUBLIC_SIGASP_API_URL` et `CORS_ORIGINS` suivent les ports Web/API choisis. Le lanceur MVP met ces valeurs a jour quand il choisit les ports. Changer un fichier d'environnement ne change pas les mots de passe deja enregistres dans un volume PostgreSQL.

Les parametres `LOCAL_ADMIN_*` sont crees dans les profils prives au bootstrap. Ne pas ajouter `LOCAL_ADMIN_PASSWORD` a `.env.example`. Les secrets bootstrap, runtime, migrator, JWT et MFA restent prives et distincts selon l'environnement cible.

## Sources conservees

Les fichiers sous `LIBRARY-v0.1.0`, `SIGASP` et `SIGASP_V041_2_DATABASE_MIGRATION_CONSOLIDATION` appartiennent a des bibliotheques, snapshots ou archives historiques independants. Leurs contrats d'environnement ne sont pas des alias du monorepo SIGASP V2 et restent inchanges.

Aucune route, table, migration, permission ou regle metier n'est modifiee par ces profils.
