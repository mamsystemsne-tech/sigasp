# PostgreSQL local reproductible

Docker Compose lance PostgreSQL 16 dans un volume nommé `template_postgres_data`. Le volume survit aux arrêts/recréations du conteneur ; il n'est supprimé que sur demande explicite.

## Démarrage

Depuis la racine du dépôt, créez votre fichier local puis choisissez un mot de passe de développement :

```powershell
Copy-Item .env.example .env
docker compose up -d postgres
docker compose ps
```

Modifiez ensuite `DB_PASSWORD` et `SEED_ADMIN_PASSWORD` dans `.env` avec des
valeurs locales non partagées. Le healthcheck doit devenir `healthy`. L'API
attend les mêmes variables `DB_*` et se connecte par défaut à
`127.0.0.1:5432`.

Après une installation Docker Desktop, redémarrez VS Code ou ouvrez un nouveau
terminal afin que la commande `docker` soit disponible dans le `PATH`, puis
reprenez avec `docker compose ps` avant les migrations.

## Schéma versionné

Après installation des dépendances Node.js :

```powershell
npm --prefix apps/api run db:migrate
npm --prefix apps/api run db:seed
npm --prefix apps/api run test
$env:RUN_DB_INTEGRATION = "true"; npm --prefix apps/api run test:integration
```

Le seed est explicitement réservé au développement local. Il crée `admin@example.test` et `alex@example.test`, avec le mot de passe défini par `SEED_ADMIN_PASSWORD` dans `.env`. Ne réutilisez jamais ce mot de passe ni ces comptes dans un environnement partagé ou de production.

Pour vérifier la réversibilité :

```powershell
npm --prefix apps/api run db:rollback
npm --prefix apps/api run db:migrate
```

## Commandes utiles

```powershell
docker compose logs -f postgres
docker compose down
docker compose exec postgres psql -U postgres -d template
```

Pour repartir d'une base entièrement vide, stoppez les services puis supprimez explicitement le volume : `docker compose down -v`. Cette dernière opération efface définitivement les données locales.
