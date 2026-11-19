# Sauvegarde et reprise PostgreSQL

## Backup local

Depuis la racine du dépôt, avec PostgreSQL démarré :

```powershell
cmd.exe /d /c "docker exec -e PGPASSWORD=$env:DB_PASSWORD template-postgres pg_dump -U $env:DB_USER -d $env:DB_NAME -Fc > backup.dump"
```

Le format custom (`-Fc`) doit être conservé hors du dépôt et chiffré dans un environnement partagé.

## Restauration de contrôle

```powershell
docker exec -e PGPASSWORD=$env:DB_PASSWORD template-postgres psql -U $env:DB_USER -d postgres -c "CREATE DATABASE restore_check"
cmd.exe /d /c "docker exec -i -e PGPASSWORD=$env:DB_PASSWORD template-postgres pg_restore -U $env:DB_USER -d restore_check --exit-on-error < backup.dump"
docker exec -e PGPASSWORD=$env:DB_PASSWORD template-postgres psql -U $env:DB_USER -d restore_check -tAc "select count(*) from information_schema.tables where table_schema='public'"
docker exec -e PGPASSWORD=$env:DB_PASSWORD template-postgres psql -U $env:DB_USER -d postgres -c "DROP DATABASE restore_check"
```

Le test local du 2026-09-04 a restauré 10 tables dans une base temporaire puis l’a supprimée. Ne lancez jamais `DROP DATABASE` sur la base de production.
