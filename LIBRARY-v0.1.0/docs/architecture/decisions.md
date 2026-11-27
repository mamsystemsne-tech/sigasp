# Décisions d'architecture

## ADR-001 — Nouvelle application séparée du template

- **Statut :** accepté, 2026-10-19
- **Décision :** créer LIBRARY comme une application neuve dans `apps/web/`.
- **Contexte :** le code historique et ses instructions reflètent une architecture de migration Gull et une stack différente de la nouvelle orientation produit.
- **Conséquence :** `TEMPLATE/` reste une référence d'analyse et de traçabilité, mais n'est pas une dépendance runtime. Les instructions racine de `AGENTS.md` gouvernent le nouveau code.

## ADR-002 — Monolithe Next.js pour la première version

- **Statut :** accepté, 2026-10-19
- **Décision :** utiliser App Router, Route Handlers et modules serveur Next.js pour la première version.
- **Raison :** réduire la complexité opérationnelle avant qu'un besoin concret d'API indépendante soit établi.
- **Réévaluation :** séparer l'API uniquement si plusieurs clients, une équipe indépendante ou des exigences de déploiement l'imposent.

## ADR-003 — Stack UI

- **Statut :** accepté, 2026-10-19
- **Décision :** Tailwind CSS, composants de style shadcn/ui et Lucide React ; pas de MUI dans le nouveau runtime initial.
- **Conséquence :** les composants Gull/MUI servent de référence fonctionnelle, pas de dépendances UI obligatoires.

## ADR-004 — Authentification fail-closed

- **Statut :** accepté, intégration initiale livrée le 2026-10-19 ; parcours PostgreSQL, politique USER/ADMIN et journalisation sûre ajoutés le 2026-10-31.
- **Décision :** routes protégées validées par session côté serveur ; les identifiants restent dans PostgreSQL et le navigateur ne fournit jamais de rôle ou d'identifiant d'autorisation. Les jetons de session sont aléatoires, stockés sous HMAC et transmis uniquement par cookie HttpOnly/SameSite=Lax, Secure en production. Les mots de passe sont vérifiés par scrypt.
- **CSRF :** POST de connexion/déconnexion exige un en-tête Origin de même origine que `APP_URL` ; SameSite=Lax complète cette défense.
- **Limites :** pas d'inscription publique ni de limiteur global au niveau infrastructure. Le rate limit IP exige un proxy de confiance validé. Les permissions ADMIN/USER restent propriétaire/participants ; toute nouvelle opération privilégiée exige un contrat et des tests. La collecte/rétention des logs et la vérification finale des secrets dépendent de l'environnement de déploiement.

## ADR-005 — Garde-fous CI et versions transitives de dépendances

- **Statut :** adopté et validé localement, 2026-10-31.
- **Décision :** ajouter un workflow GitHub Actions à permissions minimales exécutant PostgreSQL, génération Prisma, migrations déployables, tests, lint, audit des dépendances et build ; contraindre `deepmerge-ts` en 8.x pour corriger l'avis haut transitif de Prisma 6. Le plugin ESLint est classé comme dépendance de développement.
- **Raison :** empêcher une régression de qualité/sécurité et tester les migrations sur PostgreSQL dans le pipeline.
- **Validation :** `npm ci`, lint, tests, build et audit runtime réussis en local après l'override ; six avis modérés demeurent dans ESLint de développement. Le workflow GitHub Actions configuré reste à exécuter sur la plateforme.
- **Limite :** le déploiement cible et ses secrets ne sont pas encore définis.

## ADR-006 — Portée des rôles applicatifs

- **Statut :** adopté, 2026-10-31.
- **Décision :** `USER` et `ADMIN` utilisent les mêmes opérations métier authentifiées, limitées aux ressources du propriétaire ou aux participants autorisés. `ADMIN` ne signifie pas accès à toutes les données. La création du premier ADMIN reste un outil opérateur séparé ; aucune API de gestion multi-comptes n'est fournie.
- **Raison :** éviter un privilège transversal implicite en l'absence de besoin métier validé.
- **Validation :** les intégrations PostgreSQL calendrier, contacts, factures, chat et messagerie vérifient l'isolation inter-comptes lorsque l'un des comptes est ADMIN.
- **Suite :** toute nouvelle opération réservée aux ADMIN exige un contrat métier et des tests d'autorisation dédiés.

## ADR-007 — Journalisation des erreurs sans données de requête

- **Statut :** adopté, 2026-10-31.
- **Décision :** `instrumentation.js` émet des événements JSON pour les erreurs serveur avec méthode, modèle de route, type, nom d'erreur et horodatage ; elle ne journalise ni URL complète, ni en-têtes, ni message/stack.
- **Raison :** préserver une trace opérationnelle minimale sans enregistrer cookies, secrets ou données métier.
- **Limite :** stdout/stderr doit être collecté, rétentionné et alerté par l'environnement de production ; aucun fournisseur d'observabilité n'est encore choisi.

## ADR-008 — Périmètre fonctionnel de la première version

- **Statut :** adopté, 2026-11-19.
- **Décision :** `/tasks/*` est le gestionnaire de tâches persistant de référence. `/todo` reste une liste locale distincte, sans synchronisation ni promesse multi-appareil. Les comptes sont provisionnés par l'opérateur; l'inscription publique et la récupération automatique sont exclues. `ADMIN` ne reçoit ni accès transversal aux données ni gestion complète des comptes, conformément à ADR-006.
- **Décision commerce :** le catalogue et le panier servent à consulter et préparer une sélection. `/checkout` reste une revue sans création de commande, paiement ni réservation de stock. `stockStatus` est un indicateur de disponibilité, pas un inventaire transactionnel.
- **Raison :** aucun modèle de commande, paiement, quantité d'inventaire ou flux de provisionnement public n'est défini et testé.
- **Conséquence :** ne pas présenter le panier comme un achat confirmé ni les placeholders comme des fonctions métier livrées. Réouvrir cet ADR avant d'ajouter commande, paiement, réservation de stock ou inscription publique.

## ADR-009 — Précision et arrondi des factures

- **Statut :** adopté, 2026-11-19.
- **Décision :** les valeurs monétaires saisies (`amount`, `taxAmount`, `unitPrice`) acceptent au plus deux décimales; toute fraction de centime est rejetée par validation serveur, sans correction silencieuse. Les montants persistés utilisent `DECIMAL(12,2)`. Le total calculé de chaque ligne (quantité × prix unitaire) est arrondi au centime en `ROUND_HALF_UP`, puis les totaux sont additionnés.
- **Raison :** le schéma impose deux décimales et l'API calculait déjà les totaux de ligne avec `ROUND_HALF_UP`; le template Gull ne définit aucune règle comptable normative.
- **Conséquence :** toute prise en charge future de devises ou de précisions différentes exige un contrat monétaire explicite et des tests dédiés.

## ADR-010 — Proxy de confiance et headers de déploiement

- **Statut :** adopté, 2026-11-19; preuve de déploiement encore requise.
- **Décision :** la cible de production place un unique reverse proxy public devant Next.js. Le proxy termine TLS, remplace toute valeur client de `X-Forwarded-For` par une seule IP normalisée, et le port applicatif n'est accessible que depuis ce proxy. Configurer `TRUSTED_CLIENT_IP_HEADER=x-forwarded-for` uniquement lorsque ces contrôles réseau sont en place.
- **Headers :** conserver nosniff, `X-Frame-Options: DENY`, Referrer-Policy strict et interdire camera, microphone, géolocalisation et paiement via Permissions-Policy. Activer HSTS à l'edge après preuve HTTPS; `includeSubDomains` seulement après confirmation de tous les sous-domaines. Déployer CSP en report-only avec nonce-compatible scripts avant son application forcée; ne pas autoriser de source externe sans inventaire.
- **Limite :** Docker Compose local ne fournit pas de reverse proxy et aucune cible publique n'est choisie. Cet ADR définit la topologie cible, pas une preuve de mise en production.

## ADR-011 — Critères de sign-off de migration Gull

- **Statut :** adopté, 2026-11-19.
- **Décision :** la fidélité n'est pas une égalité pixel-perfect. Chaque route migrée doit préserver les interactions métier et les états utiles; comparer la structure et les écarts visuels aux sources Gull sur 360, 390, 768, 1024, 1440 et 1920 px, clavier et focus inclus.
- **Acceptation :** le propriétaire produit accepte les écarts intentionnels documentés; aucune route n'est déclarée signée sans captures source/cible et vérification comportementale. Les placeholders et écrans non exécutés restent `PARTIAL`/`BLOCKED`.
- **Conséquence :** la définition du critère est décidée, mais aucun sign-off visuel n'est inféré des tests statiques existants.

## ADR-012 — Idempotence des créations API en V1

- **Statut :** accepté pour le périmètre V1, 2026-11-19; vérification UI à terminer.
- **Décision :** ne pas ajouter de couche générique de clés d'idempotence tant que l'application n'a qu'un client web interne et aucun POST rejoué automatiquement. Les clients ne doivent pas retenter automatiquement une création après un résultat réseau ambigu; l'interface doit empêcher les doubles soumissions et permettre de réconcilier l'état. L'unicité `(ownerId, number)` protège déjà la création de facture contre un même numéro.
- **Limite :** cette politique ne déduplique pas les POST distincts hors facture. Vérifier les états de soumission et l'absence de retry automatique avant de clore le finding; réouvrir ADR si des clients externes, retries ou opérations à effet financier sont ajoutés.
