# Déploiement production

## Pré-requis d'infrastructure

- PostgreSQL accessible depuis le processus de migration et les conteneurs web ; sauvegardes, chiffrement au repos et restauration testée gérés par l'opérateur.
- Reverse proxy HTTPS qui termine TLS, écrase `X-Real-IP` avec l'adresse du client et bloque l'accès direct au conteneur. Sans cette garantie, laisser `TRUSTED_CLIENT_IP_HEADER` vide ; la limite e-mail restera active, mais la limite IP applicative sera inactive.
- Limiteur global à l'entrée (par IP et par route de connexion), collecte/rétention des logs stdout/stderr et alertes fournis par la plateforme.
- Secrets `DATABASE_URL` et `AUTH_SECRET` fournis à l'exécution par un gestionnaire de secrets ; `AUTH_SECRET` doit être aléatoire et faire au moins 32 octets. `APP_URL` doit être l'origine HTTPS canonique.

## Construire et démarrer

L'image multi-stage est construite avec Next standalone et n'inclut ni `.env`, ni `TEMPLATE/`, ni outils de développement. Le build utilise uniquement des variables factices réservées au build ; ne passez aucun secret réel avec `ARG` ou `--build-arg`.

```sh
docker build -t library-web:release .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL="$DATABASE_URL" \
  -e AUTH_SECRET="$AUTH_SECRET" \
  -e APP_URL="https://library.example.com" \
  -e TRUSTED_CLIENT_IP_HEADER="x-real-ip" \
  library-web:release
```

Le conteneur s'exécute comme utilisateur non privilégié et expose le healthcheck `/api/health`. La configuration du proxy doit conserver les cookies de session et transmettre l'origine publique correcte.

## Migrations et premier compte

Avant de faire pointer le trafic vers une nouvelle image, exécuter `npm run db:deploy` depuis le code source de la même version, avec le `DATABASE_URL` de production fourni comme secret. Ne pas exécuter `migrate dev` en production. Le script `npm run user:create-admin` est un outil opérateur à exécuter une seule fois avec accès contrôlé à la base ; ne pas créer de compte ou mot de passe par défaut dans l'image.

## Limites de validation

Le workflow CI construit aussi l'image et valide le runtime contre PostgreSQL de test. Aucun fournisseur d'hébergement, proxy, gestionnaire de secrets, collecte de logs ou politique de sauvegarde n'est choisi par le dépôt ; ces valeurs doivent être vérifiées dans l'environnement cible avant mise en service.
