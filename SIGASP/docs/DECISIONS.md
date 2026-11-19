# Decisions

## Format

Chaque decision importante doit etre ajoutee avec:

- la date
- la decision
- la raison
- l'impact

## Decisions actuelles

### 2026-07-03

Decision:
Formaliser SIGASP Design Language comme reference frontend active avec composants, templates, tokens partages et Storybook 10 compatible Vite 7.

Raison:
Le frontend doit couvrir une navigation enterprise large sans fragmenter l'UI par domaine. Les nouveaux ecrans doivent partager les memes primitives pour les listes, formulaires, onglets, steps, modales, datatables, dashboards, workflows et rapports. Storybook 8 ne declare pas la compatibilite Vite 7, alors que Storybook 10 la declare.

Impact:
`frontend/src/design-system` contient les composants SDL React, les icones metier, les templates et les stories. `packages/design-system/tokens/sdl-tokens.json` expose les tokens partageables par Electron et futurs clients mobiles. `frontend/.storybook` configure Storybook 10. La navigation longue de `AppShell` est scrollable et le test RBAC cible valide que `AUDITOR` conserve une surface lecture seule. Le contrat `httpClient` est documente: `http.*` renvoie directement `response.data`, tandis que `http.raw.*` conserve la reponse Axios brute.

### 2026-06-28

Decision:
Promouvoir `AGENTS.md` en reference SIGASP Enterprise Platform V5 et durcir le plugin securite auth.

Raison:
Le document V5 formalise les principes actifs: Security First, Offline First, API First, Event-Driven Architecture, structure modulaire cible et standard minimum des entites persistantes. Le plugin securite contenait aussi un rate limit auth dependant implicitement de Redis; en absence de Redis, cette protection stricte devenait inoperante.

Impact:
`AGENTS.md` contient maintenant la doctrine V5 prioritaire, les domaines officiels, les piliers transverses, le standard minimum des entites et les interdictions d'architecture. `backend/src/plugins/security.js` conserve le rate limit global Fastify et ajoute un rate limit auth local fiable pour `/api/auth/login` et `/api/auth/register`, avec `Retry-After`, sans supposer Redis disponible.

### 2026-06-25

Decision:
Ajouter une tranche enterprise additive pour Sales, Cash, Invoicing, Accounting, Rules, Inventory, Pharmacy, Procurement, Compliance, Analytics et Event Bus.

Raison:
SIGASP doit couvrir les flux ONG et commerciaux sans casser les modules existants. Les nouveaux domaines doivent partager les memes garanties transverses: multi-tenant, RBAC, RLS PostgreSQL, workflow, audit, documents, notifications et offline sync.

Impact:
La migration `202606250003_create_commercial_and_enterprise_extensions.js` cree les tables de fondation pour les domaines commerciaux et transverses avec `tenant_id`, `organization_id`, `workflow_instance_id`, `created_by`, `updated_by`, `deleted_at`, `audit_version` et `sync_status`. Les modules `sales`, `cash`, `invoicing`, `accounting`, `rules`, `inventory`, `pharmacy`, `procurement`, `compliance` et `analytics` exposent une premiere surface API tenant-aware. `backend/src/core/events` pose un Event Bus interne pour decoupler progressivement les modules.

### 2026-06-23

Decision:
Clarifier la hierarchie documentaire en separant les documents actifs, les archives et les points a corriger vite.

Raison:
Les anciens audits, anciennes roadmaps, livrables de phase et prompts historiques cohabitaient au meme niveau que les documents courants. Cela pouvait conduire un agent ou un developpeur a suivre un ancien etat du projet: Express au lieu de Fastify, hypothese single-tenant au lieu de SaaS multi-tenant, anciens chiffres de tests, ou anciens statuts de modules.

Impact:
`docs/README.md` devient l'index documentaire actif. Les anciens audits, roadmaps alternatives, livrables Phase 5.1, plans et rapports de tests dates sont regroupes dans `docs/archive/` avec une banniere d'archive. `docs/A_CORRIGER_VITE.md` suit les dernieres confusions documentaires a traiter. Les documents actifs restent au premier niveau de `docs/`: contexte, cahier des charges, architecture, roadmap, decisions, RBAC, deploiement, tests et todo.

### 2026-05-29

Decision:
Aligner le RBAC frontend et la page Utilisateurs sur les roles enterprise backend.

Raison:
La page Utilisateurs exposait encore principalement `ADMIN/MANAGER/AGENT` et le frontend contenait des permissions de reception (`receivings:*`) absentes du backend. Les parcours metier doivent s'appuyer sur les memes permissions que l'API pour eviter des actions visibles mais refusees serveur, ou l'inverse.

Impact:
`frontend/src/services/rbac.js` reprend le mapping enterprise et normalise `ADMIN -> SUPER_ADMIN` et `MANAGER -> ORG_ADMIN`. `UsersPage` propose les roles cibles, affiche des libelles metier et filtre les comptes legacy sans les encourager en creation. Les flux de reception utilisent maintenant `purchases:read` et `purchases:receive`, comme les routes backend. `docs/RBAC_MATRIX.md` documente la matrice actuelle par role et module. Le build frontend reste valide.

### 2026-05-29

Decision:
Consolider le RBAC backend autour des permissions granulaires et du mapping de roles legacy vers les roles enterprise.

Raison:
Les endpoints backend doivent etre proteges par `requirePermission(...)` et les roles historiques `ADMIN/MANAGER` doivent rester compatibles sans redevenir la source principale d'autorisation. Le role `AUDITOR` doit conserver une surface strictement lecture seule.

Impact:
`ADMIN` est normalise vers `SUPER_ADMIN` et `MANAGER` vers `ORG_ADMIN` pour le calcul de permissions et la creation/mise a jour d'utilisateurs. `/api/organizations/current` exige maintenant `organizations:read` et est declare avant `/:id`. Le workflow de demandes d'achat cherche d'abord les approbateurs enterprise (`ORG_ADMIN`, `SUPER_ADMIN`) avec fallback legacy. Le seed cree des comptes demo enterprise, et les tests RBAC verifient la lecture seule d'`AUDITOR`, la couverture des permissions de routes et l'absence de routes metier protegees uniquement par authentification.

### 2026-05-29

Decision:
Introduire un systeme de design frontend partage avec des tokens Tailwind et des classes utilitaires reutilisables pour ameliorer la coherence visuelle et faciliter l'evolution des interfaces SaaS.

Raison:
Les pages GUI de SIGASP utilisaient des styles Tailwind fragmentes et des composants de presentation disparates. Un design system leger reduit la dette CSS, ameliore l'accessibilite et prepare la refonte SaaS avec des composants `card`, `input-base` et `btn` uniformes.

Impact:
`frontend/src/styles.css` definit des variables CSS et des classes partagees pour les cartes, boutons et inputs. `tailwind.config.js` etend la palette, les ombres et les rayons de bord. Les composants `PageHeader`, `Panel`, `FormCard`, `StatCard`, `Modal` et `ConfirmDialog` sont aligns sur ces styles, et les pages `OrganizationsPage` et `SubscriptionsModulePage` utilisent les nouvelles classes. Le build frontend produit a nouveau une version de production valide.

### 2026-05-26

Decision:
Etendre le durcissement des schemas Fastify a un premier lot de modules secondaires et corriger le schema fournisseur incomplet.

Raison:
La suite backend signalait des warnings AJV strict mode (`missing type "object"`) et plusieurs routes secondaires restaient protegees par auth/RBAC sans contrat HTTP strict. Pour progresser vers l'exigence OWASP du cahier des charges, les modules secondaires doivent rejeter les payloads et querystrings inattendus comme les modules coeur.

Impact:
`supplierCreateBodySchema` declare maintenant explicitement `type: "object"`, ce qui supprime les warnings AJV herites par le schema update fournisseur. Les routes `alerts`, `documents`, `reports` et `subscriptions` raccordent des schemas Fastify pour params, querystring et body lorsque pertinent. La suite backend reste verte avec 62 tests.

### 2026-05-26

Decision:
Remplacer les `ALTER TABLE ... ADD CONSTRAINT IF NOT EXISTS` des migrations PostgreSQL du 26 mai par des blocs `DO $$` qui verifient `pg_constraint` avant d'ajouter les contraintes.

Raison:
La validation PostgreSQL locale a echoue sur PostgreSQL 15 avec une erreur de syntaxe: `ADD CONSTRAINT IF NOT EXISTS` n'est pas une syntaxe supportee. Les migrations de production doivent rester relancables sans dependre d'une syntaxe invalide.

Impact:
`npm run db:init` passe maintenant contre PostgreSQL local. Les migrations `202605260001_add_postgres_operational_constraints.js`, `202605260002_add_postgres_ledger_tables.js` et `202605260003_add_postgres_sync_engine_and_reporting_views.js` ajoutent les contraintes de facon idempotente via `pg_constraint`. La suite backend reste verte avec 62 tests.

### 2026-05-17

Decision:
Ajouter des schemas Fastify stricts aux modules API critiques.

Raison:
L'audit OWASP a identifie que beaucoup de routes critiques etaient protegees par auth/RBAC et validation service, mais pas encore par schemas Fastify au niveau HTTP. Cela laissait une surface de payloads inattendus et rendait les erreurs moins uniformes.

Impact:
`backend/src/common/httpSchemas.js` centralise les schemas JSON pour `products`, `suppliers`, `stock`, `purchases`, `payments` et `sync`. Les routes critiques valident maintenant `params`, `querystring` et `body` avec rejet des champs inattendus sur les ecritures metier. La suite backend passe avec 48 tests.

### 2026-05-17

Decision:
Enrichir le frontend avec une boundary d'erreur globale et un indicateur de session.

Raison:
La cible enterprise demande une interface plus robuste: une erreur React ne doit pas laisser l'utilisateur bloque sur un ecran blanc, et les access tokens courts doivent etre visibles cote experience utilisateur.

Impact:
`frontend/src/components/AppErrorBoundary.jsx` encadre l'application et propose un rechargement controle en cas d'incident UI. `frontend/src/hooks/useSessionExpiry.js` decode l'expiration du JWT et `AppShell` affiche l'etat de session dans les layouts desktop et mobile. Le build frontend passe.

### 2026-05-17

Decision:
Renforcer l'hygiene repo avec exclusions explicites des artefacts generes et un `.env.example` sans secret reel.

Raison:
L'audit P2 a releve la presence locale de `node_modules`, logs, builds, resultats de tests et bases SQLite. Ces artefacts ne doivent pas etre versionnes et les variables d'environnement doivent etre documentees sans exposer de secret.

Impact:
`.gitignore` couvre maintenant dependances, logs, builds, resultats Playwright, couvertures, bases locales et caches. `.env.example` documente PostgreSQL central, JWT, cookies, CORS et sync avec des valeurs de developpement non sensibles.

### 2026-05-17

Decision:
Durcir les refresh tokens avec detection de reuse et invalidation des sessions utilisateur.

Raison:
La rotation existante revoquait l'ancien refresh token, mais une reutilisation ulterieure d'un token deja revoque ne provoquait pas d'invalidation globale. En contexte SaaS enterprise, ce signal indique un risque de vol ou de rejeu et doit couper les sessions actives de l'utilisateur concerne.

Impact:
La migration `202605170005_harden_refresh_token_reuse_detection.js` ajoute `revoked_reason` et `replaced_by_token_id`, et active `FORCE RLS` sur `refresh_tokens` en PostgreSQL. Le service refresh token invalide toutes les sessions d'un utilisateur lorsqu'un refresh token revoque est reutilise. Un test dedie couvre le scenario de reuse, et la suite backend passe avec 48 tests.

### 2026-05-17

Decision:
Durcir PostgreSQL RLS avec `FORCE ROW LEVEL SECURITY` et executer les modules metier critiques sous contexte tenant transactionnel.

Raison:
L'audit P0 a montre que RLS etait present mais encore fragile: contexte tenant de session, role applicatif non branche, absence de `FORCE RLS` et requetes metier pouvant s'executer hors transaction tenant-aware. En SaaS multi-tenant, l'isolation doit rester garantie meme si une requete oublie un filtre applicatif.

Impact:
La migration `202605170003_harden_rls_tenant_context.js` remplace les helpers PostgreSQL par un contexte local transactionnel, active `FORCE ROW LEVEL SECURITY` sur les tables tenant-aware existantes et prepare le role `sigasp_app` sans `BYPASSRLS`. Les routes critiques `products`, `suppliers`, `stock`, `purchases`, `payments` et `sync` utilisent maintenant `fastify.withTenantContext`. La suite backend passe avec 47 tests. Une validation PostgreSQL reelle reste requise avant production.

### 2026-05-17

Decision:
Enrichir les audit logs et poser une garantie PostgreSQL append-only.

Raison:
Les exigences enterprise demandent des audit logs immuables, horodates et exploitables par bailleurs/auditeurs. Le modele precedent stockait principalement `changes` et ne bloquait pas les mutations directes de `audit_logs`.

Impact:
La migration `202605170004_harden_audit_logs_append_only.js` ajoute `module`, `old_data`, `new_data`, `device` et `created_at`, puis cree des triggers PostgreSQL qui interdisent `UPDATE` et `DELETE`. Le plugin audit renseigne les nouveaux champs et insere les logs sous contexte tenant quand disponible. La suite backend passe avec 47 tests.

### 2026-05-17

Decision:
Propager `tenant_id` depuis le contexte authentifie dans les ecritures metier critiques, sans accepter cette valeur depuis les payloads client.

Raison:
Les migrations PostgreSQL multi-tenant rendent `tenant_id` obligatoire sur plusieurs tables metier, mais les services historiques ne transmettaient que `organization_id`. Cette divergence pouvait provoquer des insertions impossibles en production PostgreSQL ou des lignes non exploitables par les futures policies RLS.

Impact:
Un helper `backend/src/common/tenant.js` normalise le contexte acteur. Les services et repositories `products`, `suppliers`, `stock`, `purchases`, `payments`, `documents` et le flux `sync` propagent maintenant `tenant_id` cote serveur sur les creations et ecritures critiques. Les routes conservent leur contrat HTTP existant et passent `request.user` aux services. Les tests d'integration verifient que le produit cree par API persiste le `tenant_id` du JWT, et la suite backend passe avec 47 tests.

### 2026-05-17

Decision:
Aligner le RBAC backend sur les roles enterprise cibles tout en conservant les roles historiques.

Raison:
Le frontend reconnaissait deja `SUPER_ADMIN`, `ORG_ADMIN`, `PROCUREMENT`, `FINANCE`, `PHARMACY`, `WAREHOUSE`, `AUDITOR` et `VIEWER`, alors que le backend validait uniquement `ADMIN`, `MANAGER` et `AGENT`. Ce decalage pouvait provoquer des refus API, des permissions incoherentes et une absence de garantie lecture seule pour `AUDITOR`.

Impact:
`backend/src/common/rbac.js` expose maintenant les roles enterprise avec permissions par domaine, `AUDITOR` est limite aux permissions `*:read`, et `roleSchema` accepte les roles cibles sans casser `ADMIN/MANAGER/AGENT`. Une migration PostgreSQL additive etend l'enum `user_role`. Les tests RBAC couvrent les roles enterprise, le service auth bloque l'escalade vers les roles plateforme, et la suite backend passe avec 47 tests.

### 2026-05-17

Decision:
Ajouter une migration de reconciliation du schema `documents` et conserver une compatibilite avec les colonnes legacy.

Raison:
L'audit du 17 mai 2026 et `npm test` ont revele que les migrations historiques pouvaient creer une table `documents` ancienne (`file_name`, `file_size`, `linked_id`) avant que le schema cible (`name`, `original_name`, `size_bytes`, `linked_entity_id`, `description`, `status`, `file_path`) ne soit applique. Le repository documents utilisait le schema cible, ce qui cassait les tests et pouvait casser les bases existantes.

Impact:
La migration `202605170001_reconcile_documents_schema.js` ajoute les colonnes cible manquantes et recopie les donnees legacy quand elles existent. Le repository documents renseigne aussi les colonnes legacy lors des insertions afin de rester compatible avec les bases deja migrees. La suite backend repasse au vert avec 42 tests.

### 2026-05-16

Decision:
Structurer le frontend autour d'une registry de modules, de guards de permissions, de hooks partages et d'une synchronisation automatique centralisee.

Raison:
Le frontend devait evoluer vers une structure production-ready sans casser les pages existantes. Les routes, la navigation et les permissions etaient encore declarees directement dans `App.jsx` et `AppShell.jsx`, avec des pages legacy utilisant des appels directs `fetch` et le token depuis `localStorage`.

Impact:
Le frontend dispose maintenant de `modules/moduleRegistry.js`, `layouts/ProtectedLayout.jsx`, `guards/RequirePermission.jsx`, `hooks/usePermissions.js`, `hooks/useOnlineStatus.js` et `sync/useAutoSync.js`. La navigation et les routes utilisent la meme source de verite, les roles enterprise sont reconnus cote UI, les pages legacy alertes/documents/abonnements pointent vers les pages module actuelles, et le statut online/offline est visible dans le shell.

### 2026-05-16

Decision:
Durcir le premier lot P0 securite avec refresh tokens cookies compatibles, contexte tenant backend fiable, audit auth explicite et endpoint `/status` protege.

Raison:
L'audit global a identifie plusieurs risques bloquants: refresh token transporte seulement en JSON, contexte RLS base sur `fastify.request`, absence de journalisation login/logout et exposition de totaux globaux via `/status`. Ces corrections reduisent le risque sans supprimer la compatibilite frontend/backend existante.

Impact:
Les refresh tokens continuent d'etre retournes en JSON temporairement, mais sont aussi poses en cookie `httpOnly`, `SameSite=Strict` et `Secure` en production. Le frontend envoie les cookies et tente un refresh silencieux. Le backend renseigne `tenant_id`/`organization_id` dans les refresh tokens, expose `withTenantContext`, protege `/status` par auth + permission `reports:read`, et supprime le `BYPASSRLS` de la migration RLS applicative.

### 2026-05-16

Decision:
Aligner `AGENTS.md` et `README.md` sur la trajectoire SIGASP enterprise: ERP SaaS multi-tenant, production-grade, securise, scalable et offline-first pour ONG et PME en Afrique.

Raison:
Le cadrage courant demande une cible plus exigeante que la simple V1 ERP: PostgreSQL RLS, refresh tokens, RBAC avance, audit logs append-only, durcissement OWASP, offline sync industrielle, observabilite et Docker production. Les agents doivent disposer d'instructions explicites pour auditer et faire evoluer le projet progressivement sans casser l'existant.

Impact:
La documentation distingue l'etat courant de la cible enterprise. Les prochaines modifications doivent etre precedees d'un audit de la zone concernee, rester incrementales, proteger la compatibilite existante et tracer toute decision touchant l'architecture, la securite, le multi-tenant, l'offline-first ou l'infrastructure.

### 2026-05-09

Decision:
Separer l'arborescence SIGASP en dossiers racine `backend/`, `frontend/`, `ai-service/`, `infra/` et `docs/`.

Raison:
Le projet doit evoluer vers une structure production-ready lisible sans casser le monolithe modulaire existant. Le backend Fastify garde sa logique interne, le frontend React reste isole, Docker est centralise dans `infra/`, et `ai-service/` reserve un emplacement sans introduire de runtime premature.

Impact:
Les scripts racine orchestrent maintenant les commandes via `npm --prefix backend` et `npm --prefix frontend`. Les migrations, seeds, tests, scripts et fichiers statiques backend vivent sous `backend/`. Docker Compose est lance via `infra/docker-compose.yml` avec des contextes explicites.

### 2026-04-01

Decision:
Creer un dossier racine `SIGASP` pour centraliser la memoire du projet.

Raison:
Eviter que l'historique du projet ne depenne uniquement des conversations et preparer une collaboration stable avec plusieurs IA.

Impact:
La documentation de reference du projet sera maintenue dans le repo.

### 2026-04-01

Decision:
Prendre `sigasp-erp` comme base d'architecture de travail.

Raison:
La structure y est plus adaptee a une construction modulaire qu'au simple prototype `sigasp-infra`.

Impact:
Les elements utiles de `sigasp-infra` seront migrés ou adaptes dans cette base.

### 2026-04-01

Decision:
Construire la premiere fusion technique directement dans le dossier racine `SIGASP`.

Raison:
Eviter de maintenir deux applications paralleles et rendre la base executable des maintenant.

Impact:
Le backend Fastify, la page statique d'inventaire, la configuration Docker et le bootstrap SQL vivent dans la meme application.

### 2026-05-19

Decision:
Restructurer le layout frontend pour separer la navigation (fixe) du contenu principal (scrollable), et proposer des en-tetes collantes sur les composants de page et de detail.

Raison:
L'experience utilisateur sur les modules ERP demande une navigation toujours accessible (sidebar fixe) tandis que le contenu peut defiler librement. Les pages detail (stock, achats, etc.) doivent conserver un en-tete visible durant le scroll pour comprendre le contexte, sans bloquer le contenu scroller en arriere-plan.

Impact:
`frontend/src/components/AppShell.jsx` utilise maintenant `h-screen overflow-hidden` au niveau racine, avec `aside.overflow-y-auto` pour la barre laterale fixe et `main.flex-1.min-h-0.overflow-auto` pour le contenu scrollable. `frontend/src/components/PageHeader.jsx` est standardise dans toutes les pages principales de l'application (Dashboard, Finance, Produits, Stock, etc.) et passe a un fond `bg-white` opaque avec bordure et ombre pour eviter le defilement visible derriere l'en-tete. `frontend/src/components/DetailPanel.jsx` adopte la meme strategie: en-tete sticky avec `sticky top-0 z-10 bg-white border-b border-slate-200/80 p-6`, contenu scrollable independant avec `overflow-y-auto`. Le build frontend compile sans erreur (844 modules, 18s).
### 2026-05-19
Decision:
Standardiser les surfaces de page secondaires avec le composant `Panel` et appliquer des sections claires sur les modules Audit, Budget, Transferts internes, Organisations, Projets, Achats, Rapports, Stock, SQLite offline et Fournisseurs.

Raison:
Unifier l'apparence des cards et des sections de tableau facilite l'usage et réduit la dette d'UI sur l'ensemble du frontend.

Impact:
Les pages principales utilisent désormais des panels blancs standardisés pour les filtres, tableaux et sections de consultation. Cette convention renforce la lisibilité, rend les chargements et les états vides plus homogènes, et supporte mieux l'évolution vers des vues modulaires et des actions de niveau page.
### 2026-04-02

Decision:
Retirer le multi-tenant du perimetre immediat de la V1.

Raison:
Le besoin produit courant est un flux inventaire exploitable de bout en bout, sans la complexite de segregation locataire.

Impact:
Le schema, les modules et les routes sont simplifies autour d'une logique single-tenant et d'un historique des mouvements de stock.

### 2026-04-02

Decision:
Structurer SIGASP en monolithe modulaire Fastify avec separation `routes / services / repositories`, JWT natif et outbox de synchronisation.

Raison:
Le besoin a maintenant depasse le seul prototype inventaire et doit couvrir auth, fournisseurs, commandes d'achat et paiements tout en restant simple a deployer et a relire.

Impact:
Le schema de donnees est etendu, chaque module expose ses propres routes, les ecritures sont tracees dans `sync_outbox`, et l'authentification est centralisee via token JWT.

### 2026-04-02

Decision:
Introduire un RBAC par permissions et etendre les modules vers des endpoints REST complets.

Raison:
La simple authentification ne suffit plus des que plusieurs profils manipulent les memes ressources. Il faut aussi exposer des operations de consultation, mise a jour et suppression compatibles avec un ERP exploitable.

Impact:
Les routes sont maintenant protegees par permissions, les roles `ADMIN`, `MANAGER` et `AGENT` sont cadres dans le code, et les modules couvrent un perimetre REST plus complet avec des gardes metier sur les operations sensibles.

### 2026-05-29

Decision:
Consolider le workflow SaaS organisation/abonnement et enrichir le dashboard avec le plan actif.

Raison:
La cible SaaS exige une separation claire entre la gestion des organisations, les abonnements et la lecture de l'etat actif. Un affichage d’organisation courant et de plan permet une experience plus coherent et facilite le pilotage du compte.

Impact:
- Ajout d'un module backend `organizations` et d'un service `subscriptions` avec routes Fastify propres.
- Renforcement frontend de la page `OrganizationsPage` pour creer, modifier et supprimer des organisations avec actions dans un tableau de données.
- Ajout du module `SubscriptionsModulePage` pour visualiser, creer et piloter les abonnements actifs.
- Enrichissement du dashboard pour afficher le plan SaaS, le statut et le prix mensuel de l'abonnement actif.
- Ajout d'un affichage du plan/ statut d'organisation dans le `AppShell` pour le shell principal.
- Amélioration du composant `DataTable` pour supporter les actions d'édition et de suppression et l'état de chargement.
- Création de tests d'intégration backend pour vérifier la création d'abonnements actifs et l'interdiction de doublons actifs.

### 2026-05-12

Decision:
Transformer SIGASP en solution SaaS enterprise sécurisée et offline-first avec multi-tenant renforcé, sécurité avancée et capacités offline complètes.

Raison:
Le cahier des charges initial évolue vers une solution enterprise prête pour la production avec isolation stricte des données, sécurité renforcée et expérience utilisateur offline-first complète.

Impact:
- Implémentation de Row Level Security (RLS) PostgreSQL pour isolation multi-tenant
- Ajout de sécurité avancée : rate limiting, audit complet, chiffrement des données sensibles
- Renforcement offline-first : synchronisation bidirectionnelle, gestion des conflits avancés, cache intelligent
- Architecture SaaS : gestion des abonnements, quotas, métriques d'usage
- Conformité : RGPD, audit trails complets, sécurité des données

### 2026-04-03

Decision:
Documenter explicitement SIGASP comme une base ERP backend + frontend deja structuree, mais encore en phase de validation runtime locale.

Raison:
Le code a avance plus vite que les documents de cadrage. Il fallait aligner `docs/` sur l'etat reel du repo et distinguer ce qui est deja implemente de ce qui reste a verifier dans l'environnement local.

Impact:
Le dossier `docs` decrit maintenant un projet monolithe modulaire plus large que l'ancien prototype inventaire, avec une roadmap de stabilisation centree sur PostgreSQL, les flux de bout en bout et le durcissement offline-first.

### 2026-04-22

Decision:
Conserver l'architecture multi-tenant implementee dans le code pour la V1.

Raison:
Le code est deja structure multi-tenant (organizationId partout, table organizations, migrations V5), et les tests/integration utilisent cette approche. Changer maintenant introduirait des refactors majeurs et risques de regression.

Impact:
La V1 sera multi-tenant avec isolation par organisation. Les modules orphelins (warehouses, transfers) seront nettoyes ou documentes comme Phase 2.

### 2026-04-22

Decision:
Evoluer SIGASP vers une architecture SaaS complete avec 18 modules, facturation et isolation renforcee.

Raison:
Le besoin utilisateur depasse maintenant un ERP simple pour aller vers une plateforme SaaS multi-tenant complete avec chaines d'approvisionnement, finances et intelligence. L'architecture actuelle supporte deja le multi-tenant, il faut l'etendre aux modules manquants.

Impact:
SIGASP devient une plateforme SaaS avec 18 modules, facturation par abonnement, alertes intelligentes et gestion documentaire. PostgreSQL reste la base de donnees principale pour la coherence technique.

### 2026-04-19

Decision:
Implementer le multi-tenant avec isolation par organisation des la V1.

Raison:
Le SaaS SIGASP necessite une isolation des donnees par client des le depart pour garantir la securite et l'echelle. L'architecture monolithique avec organization_id permet une implementation simple et efficace.

Impact:
Toutes les tables recoivent un organization_id, avec une table organizations pour gerer les clients. Migration backward-compatible avec donnees existantes assignees a une organisation par defaut.

### 2026-04-03

Decision:
Supprimer les artefacts herites du prototype inventaire qui n'etaient plus relies a l'application courante.

Raison:
Le doublon `public/index copy.html` et l'ancien module `src/modules/inventory` entretenaient une ambiguite entre l'ancien prototype et la base ERP actuelle.

Impact:
Le repo est plus lisible, la page publique renvoie uniquement vers le SIGASP courant, et les documents ne presentent plus ces artefacts comme un risque actif.

### 2026-04-03

Decision:
Supprimer les anciens doublons techniques `src/lib`, `src/modules/stocks` et `src/modules/purchase-orders`.

Raison:
Ces dossiers provenaient d'une etape intermediaire du refactoring et coexistaient avec les couches actuelles `src/common`, `src/modules/stock` et `src/modules/purchases`, ce qui entretenait une ambiguite inutile.

Impact:
Le repo ne conserve plus qu'une seule version des utilitaires et des modules actifs, ce qui simplifie la maintenance et la lecture du code.

### 2026-04-03

Decision:
Supprimer les anciens tests `*.test.js` issus de l'etape precedente pour ne garder que la suite Vitest courante.

Raison:
Ces anciens tests referencaient des couches supprimees et pouvaient recreer une confusion entre l'ancienne structure et le socle actuel.

Impact:
Le dossier `tests/` est maintenant aligne avec le choix Vitest et avec les modules encore presents dans l'application.

### 2026-04-03

Decision:
Ajouter une migration de compatibilite pour reconciler la table legacy `payments` avec le modele courant `purchases`.

Raison:
Certaines bases locales avaient conserve une ancienne table `payments` fondee sur `purchase_order_id` alors que le code applicatif et le schema cible utilisent `purchase_id`. Cette derive provoquait des erreurs runtime sur la consultation et la creation des paiements.

Impact:
`db:init` et les prochaines migrations remettent la table `payments` au format attendu, ajoutent `updated_at` si necessaire, et reduisent le risque de schema hybride entre anciennes et nouvelles versions du projet.

### 2026-04-03

Decision:
Refuser le demarrage backend en production si `DATABASE_URL` ou un `JWT_SECRET` robuste ne sont pas fournis.

Raison:
Le projet est maintenant executable de bout en bout. Il fallait eviter qu'un deploiement interne ou de demonstration parte avec une configuration de securite trop permissive ou incomplete.

Impact:
Le backend accepte toujours les valeurs par defaut en developpement local, mais echoue explicitement en production si la configuration critique n'est pas fournie.

### 2026-04-03

Decision:
Durcir la synchronisation offline avec journalisation par tentative, detection simple des conflits `server-newer` et retry automatique visible cote client.

Raison:
La premiere version offline etait trop opaque : une erreur pouvait rester silencieuse, un lot entier pouvait echouer d'un coup, et les conflits n'etaient pas differencies des autres echecs.

Impact:
Chaque changement de sync est maintenant traite individuellement, les conflits sont remontes explicitement, les erreurs reseau alimentent une strategie de retry progressif, et l'interface affiche l'etat de la file offline plus finement.

### 2026-04-03

Decision:
Faire refleter le RBAC backend dans le frontend en masquant navigation, formulaires et actions non autorises selon le role.

Raison:
L'API appliquait deja les permissions, mais l'interface exposait encore des boutons et ecrans qui menaient a des refus serveur. Il fallait reduire cette friction sans remplacer les controles backend.

Impact:
Le frontend conserve les memes regles d'autorisation que l'API pour l'affichage, tout en laissant le backend comme source d'autorite definitive.

### 2026-04-13

Decision:
Ajouter des actions utilisateur explicites sur la file offline pour rejouer ou abandonner les operations en echec/conflit.

Raison:
Le statut de synchronisation etait visible, mais l'utilisateur ne pouvait pas agir directement en cas de blocage. Cette absence de controle rallongeait la resolution des incidents de sync.

Impact:
Le badge de sync expose maintenant un panneau de pilotage avec les derniers echecs/conflits et des actions bulk (`rejouer`, `abandonner`). La reprise devient plus autonome sans changer la logique backend de conflit.

### 2026-04-15

Decision:
Ajouter une resolution de conflit offline par entree avec les choix `garder local` ou `garder serveur`.

Raison:
Le pilotage par actions globales etait utile mais insuffisant pour traiter finement les conflits fonctionnels. Certaines operations devaient etre rejouees localement, tandis que d'autres devaient etre abandonnees sans vider toute la file.

Impact:
Le frontend peut maintenant relancer une entree conflictuelle en forcant une horodatation locale recente (strategie `last-write-wins`) ou l'abandonner individuellement. Les erreurs non retryables de sync sont aussi redirigees vers la file de conflits au lieu de boucles de retry inutiles.

### 2026-04-19

Decision:
Implémenter les 18 modules SIGASP en 5 phases sequencées : Entrepôts (Phase 5.1) → Chaîne d'Achats (5.2) → Finances (5.3) → Intelligence (5.4) → Paramétrage (5.5).

### 2026-05-18

Decision:
Normaliser les sorties du module `products` côté backend pour garantir des types JS cohérents entre PostgreSQL et SQLite (tests/local/offline).

Raison:
Les environnements SQLite (tests et offline) renvoient parfois des valeurs JSON en string et des flags boolean sous forme 0/1. Cela provoquait des régressions de tests et comportement inconsistants côté frontend. Centraliser la normalisation dans le backend évite les adaptations dispersées côté client.

Impact:
- Ajout de `normalizeProduct` dans `backend/src/modules/products/service.js` pour parser `metadata` et convertir les flags 0/1 → `true`/`false`.
- Ajout de `normalizeDbProduct` dans `backend/src/modules/products/repository.js` et adaptation de `list`, `findById`, `findBySku` pour renvoyer des objets normalisés.
- Les routes `products` retournent désormais des types stables (booleans, objets JSON, nombres) indépendamment du dialecte DB.
- Les tests backend ont été exécutés et passent localement après ces changements.

Remarque opérationnelle:
Pour une couverture complète, envisager d'appliquer la même normalisation aux autres modules qui exposent `metadata` ou flags (par ex. `documents`, `alerts`) ; cela peut être fait ensuite module par module.

Raison:
Le périmètre s'est étendu de 8 modules initiaux à 18 modules complets. L'approche phasée minimise les risques d'intégration, permet la validation progressive et préserve la stabilité du runtime.

### 2026-04-23

Decision:
Aligner la documentation projet sur l'état réel du code et de l'environnement d'exécution.

Raison:
Le README et les documents de contexte contenaient des chemins absolus spécifiques à l'éditeur et ne mentionnaient pas les contraintes locales de démarrage (base PostgreSQL, occupation du port 3000).

Impact:
La documentation est plus claire pour les contributeurs et réduit les risques de confusion lors du démarrage local du backend et de la base de données.

### 2026-04-19

Decision:
Ajouter `stock_by_location` comme table de dénormalisation pour accélérer les requêtes de stock par emplacement.

Raison:
La logique multi-dépôts avec geolocalisation granulaire crée des calculs complexes de disponibilité (sommes dynamiques par location). Une dénormalisation permet d'indexer et filtrer rapidement sans agrégations coûteuses.

Impact:
- Une seule source de vérité pour le stock reste la table transactionnelle `stock_entries`
- `stock_by_location` est maintenu à jour par les mouvements (transferts, eliminations, réceptions)
- Les requêtes de consulstolck par dépôt/produit deviennent O(1) ou O(log n)
- Chaque transfert ou élimination met à jour deux entrées `stock_by_location` (source et destination)

### 2026-04-19

Decision:
Étendre la permissioning RBAC avec ~40 permissions distribuées par module (warehouses, internal_transfers, warehouse_transfers, disposal, etc).

Raison:
Les modules de Phase 5.1 introduisent des workflows d'approbation (approve, execute) et des zones sensibles (destruction, transferts inter-sites). Chaque rôle (ADMIN, MANAGER, AGENT) doit avoir des contrôles granulaires.

Impact:
- Permissions par module : .view, .create, .update, .delete pour CRUD
- Permissions métier : .approve, .execute, .reject pour workflows
- Le middleware RBAC s'étend avec guardPermission() dans chaque route
- Documentation RBAC.md à créer pour mapper rôles ↔ permissions
- Frontend masque les actions non autorisées selon request.user.permissions

### 2026-04-15

Decision:
Completer la gestion des utilisateurs via des endpoints dedies `POST /auth/users` et `DELETE /auth/users/:id`, tous deux proteges par `auth:manage`.

Raison:
Le besoin de CRUD utilisateurs dans l'interface Parametres ne pouvait pas reposer uniquement sur `register` (creation publique AGENT) et `PATCH /auth/users/:id`.

Impact:
La creation admin/manager est maintenant explicite et securisee cote backend, la suppression de compte est possible avec un garde-fou anti auto-suppression, et le frontend peut exposer un sous-menu Utilisateurs complet sous Parametres.

### 2026-04-15

Decision:
Ajouter un endpoint dedie de reinitialisation de mot de passe utilisateur `PATCH /auth/users/:id/password` protege par `auth:manage`.

Raison:
Le besoin de management administrateur depuis l'interface Parametres necessite une action explicite et tracable pour reinitialiser un compte sans modifier les autres attributs utilisateur.

Impact:
La page Utilisateurs expose une action `Reset MDP` avec confirmation locale du nouveau mot de passe, tandis que le backend valide la longueur minimale et re-hashe systematiquement avant persistance.

### 2026-04-22

Decision:
Normaliser le contexte tenant dans le JWT autour de `organizationId` et imposer un filtrage `organization_id` dans les repositories coeur.

Raison:
La migration multi-tenant existait deja dans le schema et certains modules recents, mais les modules historiques conservaient encore des acces globaux qui permettaient des lectures ou ecritures inter-organisations.

Impact:
Le payload authentifie expose maintenant une organisation coherente pour toutes les routes, et les modules `auth`, `products`, `suppliers`, `stock`, `purchases` et `payments` limitent leurs acces a l'organisation courante sauf cas administrateur explicitement global.

### 2026-05-08

Decision:
Aligner la migration des demandes d'achat sur le schema existant en utilisant des IDs entiers au lieu d'UUIDs.

Raison:
La migration `202604060001_add_purchase_requests.js` utilisait des UUIDs pour les cles primaires et etrangeres, mais le reste du schema SIGASP (organisations, utilisateurs, produits, etc.) utilise des IDs entiers auto-incrementes. Cette incohérence provoquait des erreurs de contraintes de cles etrangeres lors de l'initialisation de la base.

Impact:
Les tables `purchase_requests`, `purchase_request_items`, `purchase_request_suppliers` et `purchase_request_approvals` utilisent maintenant des IDs entiers cohérents avec le schema global, permettant une execution reussie de `npm run db:init` et une integration propre avec les autres modules.

### 2026-05-15

Decision:
Remplacer `sqlite3` par `better-sqlite3` pour l'environnement de test backend et faire les migrations multibase (PostgreSQL + SQLite compatible).

Raison:
Le module `sqlite3` (v6) genere une erreur GLIBC 2.38 lors de la compilation native sous certains environnements Linux, bloquant tous les tests. `better-sqlite3` (v12) utilise une approche plus stable et cross-platform, avec meilleure performance pour les tests en-memoire. Les tests doivent aussi etre portables entre PostgreSQL (production) et SQLite (tests), donc les migrations et seeds doivent devenir agnostiques.

Impact:
- `backend/package.json` utilise `better-sqlite3` en devDependencies
- `backend/knexfile.js` config test change vers client `better-sqlite3`
- Migrations verifient `isPostgres` avant d'appliquer RLS (PostgreSQL-only)

### 2026-05-26

Decision:
Ajouter des migrations PostgreSQL operationnelles pour le ledger stock, le ledger paiement, le moteur de sync et les vues de reporting métier.

Raison:
Le plan de rollout phase 3 implique un basculement progressif vers une source de verite Postgres plus robuste pour le stock, les paiements, le sync et le reporting. La base existante contenait deja des migrations RLS et tenant-aware, mais pas encore les tables et vues de gouvernance necessaires au deploiement entreprise.

Impact:
- `backend/db/migrations/202605260001_add_postgres_operational_constraints.js` ajoute des contraintes et index critiques sur les tables existantes.
- `backend/db/migrations/202605260002_add_postgres_ledger_tables.js` cree `stock_ledger` et `payment_ledger`, puis la vue `stock_balances`.
- `backend/db/migrations/202605260003_add_postgres_sync_engine_and_reporting_views.js` cree `device_registry`, `sync_batches`, `sync_conflicts` et les vues `v_purchase_finance` / `v_stock_health`, avec RLS sur les nouvelles tables.
- `docs/DEPLOYMENT_RUNBOOK_POSTGRES.md` formalise le deploiement staging et production, ainsi que le rollback et la surveillance.
- Migrations supportent les deux dialects : `SUBSTR()` vs `LEFT()`, conditions pour RLS
- Tests et seeds utilisent DELETE+sqlite_sequence reset au lieu de TRUNCATE (SQLite-only)
- Audit_logs permet entity_id nullable pour les scenarios audit incomplets
- Tests restent deterministes et reproductibles sans dependance PostgreSQL locale

### 2026-05-15

Decision:
Autoriser entity_id nullable dans la table audit_logs pour supporter les audit trails incomplets.

Raison:
Le systeme d'audit actuellement essaie de loger toutes les actions, mais certaines operations (batch sync, housekeeping) n'ont pas d'entity_id pertinente. Forcer entity_id NOT NULL causait des crashes lors des seeds et des mouvements de donnees sans context entite specifique.

Impact:
- Migration `20260515020905_make_audit_logs_entity_id_nullable` change la contrainte
- Le plugin audit.js peut maintenant logger les actions sans entite specifique
- Les seeds peuplent les audit_logs sans errors de contrainte
- Les tests d'integration seeds reussissent et peuplent correctement la base de test

### 2026-05-26

Decision:
Etendre le catalogue produits vers un modele MSI normalise en conservant `products` comme endpoint compatible et en externalisant les fabricants, les capacites de service et les canaux de distribution.

Raison:
Le catalogue historique ne couvrait pas les besoins ONG/pharmacie: classification OMS, fabricant homologue, assurance qualite, canaux terrain, capacites de service, suivi lot/peremption/froid/narcotique. Stocker tous ces elements dans une seule table aurait fragilise les recherches, les updates partielles et la sync offline.

Impact:
- `products` porte les attributs MSI principaux et garde les champs historiques `sku`, `name`, `description`, `unit`, `unit_price`, `reorder_level`.
- `manufacturers`, `product_service_capabilities` et `product_channels` isolent les donnees repetables, avec `tenant_id`, `organization_id`, FK et RLS PostgreSQL forcee.
- L'API expose `GET/POST /api/products/manufacturers` et renvoie `channels` + `serviceCapabilities` dans les produits pour eviter les pertes lors de l'edition.
- Le frontend catalogue ajoute filtres MSI, selection fabricant et affichage canaux/services tout en conservant les parcours existants.

### 2026-05-26

Decision:
Formaliser une roadmap Enterprise SaaS SIGASP fondee sur le monolithe modulaire Fastify existant, PostgreSQL obligatoire en production, et une extraction microservices progressive uniquement apres stabilisation des contrats, tests, RLS, observabilite et outbox.

Raison:
La demande de cible enterprise mentionne Express et microservices, mais le code reel est deja structure autour de Fastify, plugins, schemas, Knex et modules metier. Remplacer Fastify ou extraire trop tot augmenterait le risque sans benefice immediat. Le verrou prioritaire reste la maturite SaaS: PostgreSQL reel, RLS, auditabilite, gouvernance API, monitoring, CI/CD et workflows.

Impact:
- `docs/archive/roadmaps/ENTERPRISE_SAAS_ROADMAP_2026-05-26.md` conserve la reference historique ayant servi a formaliser le durcissement enterprise.
- Le plan directeur actif est maintenant maintenu dans `docs/ROADMAP.md`, avec l'index courant dans `docs/README.md`.
- La production cible PostgreSQL-only; SQLite reste limite aux tests, au developpement local et au stockage offline embarque.
- Les prochaines phases sont ordonnees P0 a P6: verrou production, securite/API governance, offline industriel, workflows ERP, observabilite/ops, BI/analytics, microservices progressifs.

### 2026-05-26

Decision:
Ajouter un lot enterprise core couvrant MFA TOTP, observabilite applicative, handler d'erreur centralise et moteur de workflow reutilisable.

Raison:
Les priorites enterprise demandent une securite auth renforcee, des endpoints de supervision production, une gestion uniforme des erreurs et des transitions metier controlables. Ces briques sont transverses et peuvent etre ajoutees sans rompre les endpoints existants.

Impact:
- MFA TOTP natif sans dependance externe ajoute sur `/api/auth/mfa/setup`, `/api/auth/mfa/verify` et `/api/auth/mfa/disable`.
- La connexion exige `mfaCode` lorsque `mfa_enabled` est actif, avec code erreur stable `MFA_REQUIRED`.
- Migration `202605260004_add_user_mfa_columns.js` ajoute les colonnes MFA aux utilisateurs.
- Plugin observability expose `/live`, `/ready` et `/metrics` au format Prometheus minimal.
- `backend/src/common/errors.js` centralise la construction des erreurs et conserve la compatibilite avec les appels historiques `createError(message, status)` et `createError(status, message)`.
- `backend/src/common/workflowEngine.js` fournit un moteur de transitions, branche sur le workflow d'achat pour empecher les transitions de statut incoherentes.
