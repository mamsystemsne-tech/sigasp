# TASK-001 — Authentification et sessions serveur

- **Statut :** PARTIAL
- **Date de dernière revue :** 2026-10-31

## Livré
- Formulaire de connexion sans inscription publique ; validation serveur des champs avec Zod et message d'erreur d'identifiants générique.
- Hash/validation des mots de passe scrypt ; vérification coûteuse également exécutée pour une adresse inconnue.
- Sessions aléatoires en base, jeton seulement transmis au navigateur, valeur persistée protégée par HMAC.
- Cookie de session HttpOnly, SameSite=Lax, Secure en production, durée de vie de sept jours.
- Validation des sessions/expiration/compte actif côté serveur dans le layout protégé ; révocation de session à la déconnexion.
- Contrôle d'origine exact sur les POST de connexion et déconnexion.
- Menu du compte relié à l'utilisateur authentifié et formulaire de déconnexion.
- Limite atomique en PostgreSQL à 10 tentatives par e-mail sur 15 minutes, partagée entre instances.
- Limite atomique à 60 tentatives par IP sur 15 minutes, lorsque `TRUSTED_CLIENT_IP_HEADER` cible un en-tête IP écrasé par le proxy ; seules les valeurs IP uniques et valides sont acceptées et seuls leurs HMAC sont stockés.

## Validation
- `npm test` : PASS, 26 tests au dernier lancement.
- `npm run lint` : PASS avec le flat config officiel `@next/eslint-plugin-next` / Core Web Vitals.
- `npm run db:generate` et `npm run db:migrate` : PASS avec Prisma CLI/Client 6.19.3 ; la migration initiale est appliquée à PostgreSQL local.
- `npm run build` : PASS ; les routes protégées sont générées comme routes serveur dynamiques.
- `npm run test:auth-integration` : PASS sur PostgreSQL local avec `TRUSTED_CLIENT_IP_HEADER=x-real-ip` : limite e-mail au 11e essai, limite IP au 60e essai même avec une adresse e-mail nouvelle, Origin et taille de corps, connexion, cookie sécurisé, accès protégé, expiration, révocation et déconnexion.
- Parcours navigateur production avec un compte ADMIN temporaire : connexion réussie et accès à `/dashboard/v1` à `/dashboard/v4` ; compte temporaire supprimé après l'audit.
- La page de connexion et les quatre dashboards ont été mesurés aux largeurs 360, 390, 768, 1024, 1440 et 1920 px. Aucun débordement horizontal du document n'a été constaté sur les 24 mesures des dashboards.
- POST sans Origin vers login et logout : chacun a répondu HTTP 403 avant toute requête base de données.

## Limites / décisions
- Aucun endpoint d'inscription ni mot de passe par défaut n'est fourni.
- Le compte doit exister dans PostgreSQL avec un mot de passe hashé au format scrypt produit par `lib/auth/password.js`.
- Les vérifications de session nécessitent PostgreSQL accessible et `DATABASE_URL` valide.
- `AUTH_SECRET` doit être un secret aléatoire d'au moins 32 octets ; la valeur exemple est expressément rejetée.
- Le test visuel utilisait un secret éphémère uniquement dans l'environnement du serveur local ; aucun secret de test n'a été écrit dans les fichiers.
- `TRUSTED_CLIENT_IP_HEADER` est vide par défaut. Ne le configurer que si le proxy de confiance écrase l'en-tête avec une seule IP valide et empêche tout accès direct à l'application ; le code ne peut pas vérifier cette propriété de réseau.
- Ne pas considérer cette tâche comme prête pour la production : la limite par IP n'est active qu'avec la configuration réseau de confiance vérifiée. Les contrôles d'autorisation métier par opération, la configuration de déploiement et l'audit des secrets restent à traiter.

## Mise à jour production (2026-10-31)
- Le workflow `.github/workflows/quality.yml` lance les tests d'intégration PostgreSQL pour les domaines existants, les tests unitaires, lint et build.
- Les handlers métier vérifient une session serveur et filtrent les ressources via le propriétaire ou les participants. Politique explicite : `ADMIN` et `USER` accèdent uniquement à leurs ressources ; ADMIN ne reçoit aucun privilège transversal implicite. Les tests PostgreSQL calendrier, contacts, factures, chat et messagerie vérifient l'isolation des deux rôles.
- La configuration du proxy, le limiteur global, la journalisation opérationnelle sans données sensibles et la revue de secrets d'environnement restent des prérequis de déploiement.
