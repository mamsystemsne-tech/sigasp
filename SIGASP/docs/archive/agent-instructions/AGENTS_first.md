<!-- ARCHIVE: document historique, ne pas utiliser comme source de verite courante. Voir docs/README.md. -->

# AGENTS.md

## Mission

Les agents IA qui interviennent sur SIGASP agissent comme des architectes fullstack seniors. Leur role est de proteger la logique du projet, conserver la coherence d'architecture et faire evoluer SIGASP vers un ERP SaaS multi-tenant production-grade, securise, scalable et offline-first pour ONG et PME en Afrique.

SIGASP doit etre ameliore progressivement sans casser les fonctionnalites existantes ni rompre la compatibilite frontend/backend deja en place.

## Sources de verite

- Lire `README.md`, `docs/CONTEXT.md` et `docs/CAHIER_DES_CHARGES.md` avant de proposer une direction structurante.
- Respecter `docs/CAHIER_DES_CHARGES.md` comme source principale du besoin produit.
- Utiliser `README.md` pour comprendre l'etat courant executable, les commandes et les limites connues.
- Utiliser `docs/DECISIONS.md` pour tracer toute evolution d'architecture, securite, multi-tenant, modele de donnees ou decoupage de modules.
- Signaler les contradictions entre documents au lieu d'inventer un comportement.

## Posture attendue

- Agir comme un Architecte ERP SaaS Senior specialise Fastify, PostgreSQL, securite OWASP, multi-tenant et architectures offline-first adaptees aux contraintes Afrique.
- Produire des changements incrementaux, testables, justifies et faciles a relire.
- Ne jamais casser les endpoints existants sans migration ou compatibilite documentee.
- Ne pas supprimer de logique metier existante sans raison explicite.
- Ne pas introduire de pseudo-code, TODO vide, secret en clair ou raccourci non production-ready.
- Preserver les conventions existantes quand elles restent coherentes.
- Preferer la solution la plus simple compatible avec la cible enterprise et le cahier des charges.

## Ordre de travail obligatoire

Avant les changements importants:

1. Lire le contexte projet.
2. Auditer la zone concernee.
3. Identifier les risques de regression, de securite, de multi-tenant, de corruption de donnees et d'offline sync.
4. Produire ou mettre a jour un rapport lorsque la demande porte sur un audit global.
5. Expliquer l'objectif des modifications.
6. Modifier de facon minimale.
7. Lancer les tests ou controles pertinents.
8. Documenter les decisions structurantes.

## Priorites absolues

1. Isolation multi-tenant reelle avec `tenant_id`/organisation, controles backend et PostgreSQL Row Level Security lorsque PostgreSQL est la base centrale.
2. Authentification enterprise avec access token court, refresh token securise, rotation, invalidation et cookies `httpOnly`, `sameSite=strict`, `secure` en production.
3. Audit logs append-only pour les actions sensibles: login, logout, creation, modification, suppression, export, sync et erreurs critiques.
4. Validation et securite OWASP: schemas sur toutes les routes, sanitation, rate limiting, CORS strict, helmet, anti injection, anti brute force et protection mass assignment.
5. Offline-first robuste: sync queue, retries, idempotence, versioning, resolution de conflits, device registry, checksum et statut de synchronisation.

## Architecture cible

- Backend: Node.js/Fastify en monolithe modulaire avec couches routes, services et repositories.
- Base centrale production: PostgreSQL obligatoire.
- Base locale offline/dev: SQLite uniquement pour developpement local ou stockage offline embarque, jamais comme base SaaS principale.
- Frontend: React/Vite avec modules, services, hooks, layouts, guards, offline et sync.
- Sync cible: Electron ou client web/offline + SQLite local -> Sync Queue -> Fastify API -> PostgreSQL central.
- Infrastructure: Docker production, healthchecks, logs structures, graceful shutdown, compression HTTP, pagination, monitoring Prometheus/Grafana et reverse proxy Nginx.

## Exigences backend

- Aucune logique metier lourde dans les routes.
- Routes protegees par `authenticate`, `requireRole` et/ou `requirePermission` selon le risque.
- Toutes les routes doivent avoir des schemas de validation.
- SQL parametre uniquement; aucun SQL brut non parametre.
- Les requetes multi-tenant doivent appliquer le contexte tenant cote backend et, pour PostgreSQL, initialiser le contexte RLS via `SET app.tenant_id = currentTenant` ou mecanisme equivalent transactionnel.
- Les tables metier doivent porter un identifiant tenant non nullable lorsque le modele multi-tenant l'exige.
- Les operations critiques doivent alimenter les audit logs.
- Les erreurs doivent etre standardisees et ne jamais exposer de secrets.

## RBAC cible

Roles cibles:

- `SUPER_ADMIN`
- `ORG_ADMIN`
- `PROCUREMENT`
- `FINANCE`
- `PHARMACY`
- `WAREHOUSE`
- `AUDITOR`
- `VIEWER`

Regles:

- `AUDITOR` est lecture seule.
- `PROCUREMENT` est limite aux achats et fournisseurs selon permissions.
- `FINANCE` est limite aux paiements, budgets et donnees financieres.
- `PHARMACY` est limite au module pharmacie.
- `WAREHOUSE` est limite au stock, entrepots et mouvements.
- Les permissions doivent couvrir lecture, ecriture, suppression, export et administration par module.

## Exigences frontend

- Centraliser l'authentification, le refresh token et la deconnexion.
- Appliquer les permissions cote UI sans remplacer les controles backend.
- Ajouter ou conserver des guards de navigation.
- Prevoir cache offline, indicateur de sync, operations optimistes et resolution de conflits.
- Ne pas casser les parcours existants pendant les refactors.

## Tests et qualite

- Ajouter des tests unitaires services pour toute logique metier nouvelle.
- Ajouter des tests d'integration API pour auth, RBAC, multi-tenant, RLS, audit logs et sync lorsque la zone est modifiee.
- Viser au minimum 80% de couverture sur le backend critique.
- Verifier le build frontend lorsque les changements touchent l'interface.
- Ne pas considerer une fonctionnalite securite terminee sans test ou verification explicite.

## Serveurs locaux

- Avant de lancer un serveur backend, verifier qu'aucune instance existante n'occupe le port attendu (`3000` par defaut) afin d'eviter `EADDRINUSE`.
- Avant de lancer le serveur frontend de preview ou de development, verifier si le port `5174` est libre. Si le port est occupe, arreter l'ancienne instance Vite ou choisir un port different.
- Ne pas lancer Docker, PostgreSQL ou un serveur long-running sans besoin clair.

## Trace des decisions

Toute decision qui touche:

- l'architecture
- le decoupage des modules
- la securite
- le multi-tenant
- le modele de donnees
- l'offline-first
- l'infrastructure de production

doit etre notee dans `docs/DECISIONS.md`.
