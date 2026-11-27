# LIBRARY — Migration et consolidation de Gull

LIBRARY est la cible propre de migration du template **Gull**. Le but est de migrer ses écrans, layouts, composants, assets et interactions, puis de consolider l’architecture et la qualité. Ce projet est une application de gestion et de bibliothèque de composants indépendants et réutilisables pour plusieurs projets.

## Sources et cible

- `TEMPLATE/gull/` : source Gull à inspecter pour la fidélité visuelle et comportementale.
- `TEMPLATE/apps/web/` et `TEMPLATE/apps/api/` : migration et intégration historiques, à auditer et réutiliser sélectivement.
- `TEMPLATE/docs/` : manifests, contrats API, inventaires, audits et plan de migration ; ces rapports sont des indices historiques et doivent être revérifiés.
- `apps/web/` : application cible LIBRARY.
- `docs/migration/` : matrice de migration, écarts et rapports des tâches.

## Stack UI cible

- Next.js App Router et JavaScript/JSX
- Tailwind CSS
- shadcn/ui
- Lucide React

Le monolithe Next.js App Router est la cible : React Server Components par défaut, Route Handlers et services côté serveur, Prisma ORM et PostgreSQL. Un service API séparé ne sera ajouté que si un besoin est justifié dans les décisions d’architecture.

## Principes de migration

1. Migrer écran par écran en associant route Gull → route LIBRARY.
2. Préserver les assets et les interactions pertinentes.
3. Pas de données métier fictives en runtime.
4. Contrôles d’accès côté serveur.
5. Responsive, WCAG 2.2 AA, tests et comparaison visuelle avant validation.
6. Ne pas modifier ni supprimer les sources historiques de `TEMPLATE/` sans autorisation.

## Démarrage

Depuis la racine du dépôt, utiliser les commandes déclarées dans `package.json`. Les résultats d’installation, de lint, de test et de build doivent être vérifiés dans l’environnement réel avant de considérer le projet validé.

`npm run package:final` crée une archive de livraison LIBRARY dans `release/`. Elle exclut `TEMPLATE/`, les dépendances, les sorties de build et les secrets ; seul `.env.example` est conservé comme exemple de configuration.

### Authentification locale

Docker Compose publie la base LIBRARY sur `127.0.0.1:5433` par défaut, car le port 5432 peut être déjà utilisé par une autre base locale. `LIBRARY_POSTGRES_PORT` permet de modifier le port; `DATABASE_URL` doit utiliser le même.

Le formulaire de connexion utilise des sessions PostgreSQL et le hashage scrypt. Pour l'activer localement, configurer `DATABASE_URL`, `AUTH_SECRET` (32 octets aléatoires minimum) et `APP_URL` dans un fichier `.env` non versionné, exécuter `npm run db:migrate`, puis créer le premier administrateur avec `npm run user:create-admin`. `ADMIN_NAME`, `ADMIN_EMAIL` et `ADMIN_PASSWORD` peuvent être renseignés dans `.env` pour un provisionnement sans interaction ; si une valeur manque, elle est demandée dans le terminal (mot de passe sans écho). Le mot de passe du compte est toujours haché avant son stockage. La commande reconnaît sans le modifier un administrateur actif déjà provisionné avec les mêmes identifiants ; elle refuse de réutiliser une adresse qui appartient à un autre compte. Les valeurs d'exemple de `.env.example` ne sont pas des identifiants utilisables et doivent être remplacées. Aucun compte ou mot de passe par défaut n'est fourni.

La limitation de débit et les tests d'intégration PostgreSQL ne sont pas encore disponibles ; cette intégration n'est donc pas déclarée prête pour la production.

## État

La base applicative et l'authentification serveur constituent un socle de migration, pas la preuve d’une migration Gull terminée. Avant la production, compléter le rate limiting et les tests PostgreSQL ; côté migration, la prochaine étape est de valider visuellement les dashboards connectés et de corriger les écarts responsive mesurés.
