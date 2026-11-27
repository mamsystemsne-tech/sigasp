# Socle sécurité — état actualisé

- [x] `.env` ignoré par Git ; `.env.example` fourni sans secret utilisable.
- [x] Routes du dashboard protégées côté serveur par une session validée ; accès refusé sans session valide.
- [x] Sessions persistées avec HMAC du jeton, expiration, révocation au logout et suppression des sessions expirées/inactives à la validation.
- [x] Authentification par mot de passe scrypt avec comparaison en temps constant ; tests unitaires de hash/validation.
- [x] Cookies HttpOnly, SameSite=Lax, Secure en production, avec expiration explicite.
- [x] Mutations de connexion/déconnexion refusées si l'en-tête Origin n'est pas celui de `APP_URL`.
- [x] Limitation des tentatives par adresse e-mail normalisée, clé HMAC, fenêtre atomique de 15 minutes et rétention bornée des anciens buckets.
- [ ] Déployer un limiteur global/par adresse IP à l'infrastructure et confirmer que le proxy remplace les en-têtes de forwarding non fiables. Le limiteur atomique en base par adresse e-mail et IP existe ; l'IP n'est fiable que si le proxy le garantit.
- [x] Journaliser les erreurs de requête côté serveur en JSON avec méthode, route, contexte, classe d'erreur et horodatage ; exclure query, headers, cookies, message et stack.
- [x] Matrice minimale d'autorisation serveur : `USER` et `ADMIN` peuvent appeler les opérations authentifiées sur leurs seules ressources ; `ADMIN` n'est pas un superutilisateur et ne lit pas les données d'autres comptes. Aucun endpoint d'administration métier n'existe ; le provisioning ADMIN est un script opérateur.
- [x] Tester sur PostgreSQL local la connexion, les accès non authentifiés, l'expiration/révocation des sessions et la déconnexion.
- [x] Tester sur PostgreSQL l'isolation USER/ADMIN pour calendrier, contacts, factures, chat et messagerie ; le rôle n'accorde pas d'accès transversal.
- [x] Fournir un script interactif d'approvisionnement du premier compte ADMIN, mot de passe masqué, sans inscription publique.

Les tests d'intégration du projet couvrent le parcours de session et les opérations métier sur PostgreSQL local. L'isolation USER/ADMIN est vérifiée sur les domaines calendrier, contacts, factures, chat et messagerie. Les erreurs serveur sont émises sur stdout/stderr sans contenu de requête ou détails d'erreur ; l'infrastructure cible doit encore assurer collecte, rétention et alertes. Le workflow CI est configuré pour exécuter lint, tests unitaires et d'intégration, migrations et build. Aucun déploiement de production avant résolution des cases non cochées et validation de l'infrastructure cible.
