# Docker

## Développement
Copier `.env.example` vers `.env`, puis :

`docker compose -f docker-compose.dev.yml up -d`

## Full stack
Le compose complet suppose que les Dockerfiles API et Web sont cohérents avec
les applications. Vérifier les scripts de démarrage avant déploiement.

Les secrets de production ne doivent jamais provenir de `.env.example`.
