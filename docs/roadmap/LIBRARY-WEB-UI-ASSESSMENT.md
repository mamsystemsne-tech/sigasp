# Audit des sources web UI/UX LIBRARY

Date : 22 novembre 2026

## Conclusion

`C:\LIBRARY\apps\web` est une application Next.js/Gull avec des motifs visuels
réutilisables, pas une interface métier SIGASP prête à connecter. Les sources
ont été inventoriées et sont déjà présentes sous forme d'archive dans
`apps/web/LIBRARY-v0.1.0.zip`. Le demandeur a confirmé détenir les droits sur
Gull et ses assets et a explicitement autorisé leur copie, leur transfert et
leur adaptation pour SIGASP. Le shell et l'écran d'accès Gull sont donc adaptés
dans `apps/web`; ils restent reliés uniquement aux routes et états réels SIGASP.

Cet audit est statique et en lecture seule. Les dépendances, sorties générées,
fichiers d'environnement et journaux ont été exclus. Aucun test, build,
serveur, script Prisma ou migration n'a été lancé.

## Inventaire constaté

Les formulaires Stock et fournisseurs utilisent le panneau SIGASP
`LibraryFormPanel`, adapté du motif `LayoutCard` de `LIBRARY-v0.1.0`.
Les payloads, permissions et règles métier restent ceux des contrats NestJS.

Hors dépendances et sorties générées, le scan compte 426 fichiers dans
`C:\LIBRARY\apps\web`, dont 109 pages de route, 105 fichiers de composants,
50 fichiers `lib`, 101 fichiers de tests et 8 spécifications E2E. Le dossier
`public` contient 9 assets.

La stack de l'application source est Next.js 16, React 19, Tailwind CSS 4,
Lucide et des utilitaires CVA/clsx. Son `package.json` dépend aussi de Prisma
et déclare des scripts de base de données. Le frontend cible de SIGASP ne doit
pas importer ce modèle d'accès aux données : NestJS, Knex et PostgreSQL restent
les autorités côté serveur.

L'archive LIBRARY de `apps/web` compte 712 entrées; les empreintes des fichiers `package.json`, `AppShell.jsx`,
`button.jsx` et `globals.css` correspondent aux fichiers source sélectionnés
dans `C:\LIBRARY`. Cela ne prouve pas l'identité de chaque entrée de l'archive.
Les adaptations réutilisent des motifs du shell Gull, sa palette, le logo,
Nunito et les fonds d'authentification `photo-wide-4.jpg` et
`photo-long-3.jpg`. Les images autorisées sont transférées dans
`apps/web/public/gull-assets/images`; aucun parcours, endpoint ou accès Prisma
de LIBRARY n'est repris.

La feuille globale source a été examinée sélectivement : palette/tokens utiles,
Nunito local et indications de focus/sélection sont adaptés dans la feuille
SIGASP. Les styles de plages, toasts, tooltips, graphiques et animations qui
ne correspondent à aucun composant livré ne sont pas importés; Tailwind 4 et
les polices distantes ne sont donc pas ajoutés au workspace. Le packaging
Next standalone n'embarque que `logo.png`, `photo-wide-4.jpg` et
`photo-long-3.jpg`, les trois images référencées par l'interface actuelle.

## Évaluation des composants

| Zone source | Réutilisation envisageable | Limites constatées |
|---|---|---|
| `components/layout/AppShell.jsx` | Motifs de navigation latérale/compacte/horizontale, recherche, menus, focus et adaptations responsive | La navigation est limitée aux routes SIGASP existantes; aucune URL ni commande métier Gull n'est conservée |
| `components/ui/button.jsx` | Primitive de bouton et tailles adaptées au shell | Classes et API SIGASP conservées; les tailles supplémentaires servent les actions du shell |
| Shell d'accès | Fond, palette, composition et ressources visuelles d'authentification Gull | Formulaires, authentification, MFA et session restent les parcours SIGASP |
| Formulaires et tableaux | Composition visuelle, états vides, formulaires accessibles, tableaux responsives | Plusieurs contrôles sont explicitement désactivés ou locaux; ils ne constituent pas des workflows connectés |
| Catalogue produits | Présentation de liste et badges d'état comme inspiration | `stockStatus` est un champ simple issu de Prisma; il ne représente ni ledger, ni emplacement, ni lot, ni transfert |
| Finance et graphiques | Mise en page de panneaux et quelques graphiques SVG avec alternatives tabulaires accessibles | Données orientées factures, montants USD ou placeholders; ce n'est pas le ledger Finance SIGASP |

Aucune page métier dédiée aux réceptions Stock, transferts, lots,
approvisionnement ou affectations Workflow n'a été trouvée dans les routes
LIBRARY. Ces vues devront être conçues à partir des contrats SIGASP existants;
elles ne peuvent pas être obtenues par simple renommage des écrans Gull.

## Correspondance avec SIGASP

Les écrans livrés consomment les contrats OpenAPI NestJS existants pour
Auth, Stock, Transferts, Procurement, Workflow, Lots, Finance et Offline. La
commande Transferts réutilise le panneau de formulaire issu de LIBRARY pour la
création, puis les actions d'exécution/annulation sont disponibles selon RBAC.
Workflow propose aussi les transitions depuis le graphe courant, avec motif et idempotence; aucun etat ou permission n'est invente. Les références proviennent des API Stock/Lots et toutes les mutations passent
par NestJS. Les
références actuelles couvrent 79 opérations; aucun contrat ne doit être élargi
implicitement pour s'adapter à une page source.

- Les données et mutations passent par l'API; ne pas réutiliser Prisma,
  ses modèles, ses Route Handlers, son authentification ou ses migrations.
- Le client ne décide pas de l'autorisation : les permissions RBAC et
  l'isolation tenant restent contrôlées côté serveur.
- Les montants reçus des contrats doivent conserver leur précision décimale;
  ne pas les convertir en nombres flottants pour les calculs.
- La navigation devra refléter les domaines et permissions réellement livrés,
  sans exposer de liens Gull ou des routes non implémentées.

## Écarts et risques

- Les droits sur Gull et ses assets ont été explicitement confirmés par le
  demandeur, qui a autorisé la réutilisation, le transfert et l'adaptation dans
  ce dépôt. Cette autorisation est la source de décision consignée ici; elle ne
  constitue pas une déclaration indépendante sur d'éventuelles obligations
  d'attribution ou conditions tierces.
- La documentation historique sous `TEMPLATE/docs` décrit notamment MUI et
  des composants Shell séparés, alors que le package courant utilise Tailwind
  et ne déclare pas MUI. Le code courant et le manifeste npm priment.
- L'audit de migration LIBRARY daté du 17 novembre mentionne des validations
  visuelles et des routes encore partielles. Le scan présent ne relance pas ces
  validations. Ce même audit comptait 104 routes à sa date; l'inventaire direct
  du code actuel en trouve 109.
- Cet audit ne vaut ni validation d'accessibilité complète, ni preuve visuelle,
  ni compatibilité API, ni certification de production.

## Suite et statut

### Revue de l'interface du shell — 3 décembre 2026

Le shell Gull affichait auparavant une cloche ouvrant un état « source à intégrer »
et une entrée Paramètres désactivée « À venir ». Aucun contrat API SIGASP de
notifications ni page Paramètres n'est livré; ces contrôles ont été retirés
pour éviter des affordances non fonctionnelles dans le MVP. Le test navigateur
vérifie qu'ils restent absents. Le build Next, les 25 tests Web, les 30 E2E
mock, `check:no-ts` et `git diff --check` passent après le changement. Cela ne
retire ni n'ajoute de fonction métier API.

1. Les droits et l'autorisation de transfert ont été confirmés par le
   demandeur; le shell Gull et les assets visuels sont adaptés dans SIGASP.
2. La frontière navigateur→API, le client Bearer et la session en mémoire sont
   décidés pour le MVP dans [ADR-0016](../architecture/ADR-0016-web-api-session.md).
3. Le shell Gull adapté, l'écran d'accès avec fonds Gull et le parcours
   commandes/réceptions coexistent dans `apps/web`; aucun modèle Prisma,
   endpoint ou authentification LIBRARY n'est utilisé.
4. Les 7 tests Node et les 2 tests Playwright mock passent. Le parcours mock
   vérifie également l'entrée dans la recherche au clavier, le confinement
   Tab/Shift+Tab et le retour du focus après fermeture de la recherche et du
   tiroir mobile, ainsi que le retour du focus au bouton du menu de compte
   après Échap. Il vérifie aussi que les cartes Connexion/MFA ont un titre de
   niveau 2 sous le titre de page niveau 1 et mesure le contraste des textes
   Gull ciblés (connexion/MFA, shell, réception, badges et placeholders)
   à >= 4,5:1; les gris insuffisants ont été remplacés sur les surfaces
   claires. Deux tests
   Playwright supplémentaires passent contre NestJS/PostgreSQL 16 jetables :
   réception réelle, rejeu idempotent, CORS local et refus RBAC pour
   `STOCK_VIEWER`. Le parcours réel n'utilise que des comptes synthétiques.

Le build Next, les tests Node et les E2E mock passent; l'E2E API réelle passe
séparément avec données jetables. La suite mock vérifie l'absence de
débordement à 320/1440 px, le focus clavier des dialogues et la hiérarchie des
titrages Connexion/MFA. Le build API et `check:no-ts` passent; aucun schéma,
dictionnaire/ERD ou contrat OpenAPI n'a changé. Le CORS de production, la
CSP/XSS, les contrastes non couverts par le test ciblé, l'accessibilité lecteur d'écran et l'accessibilité
complète restent à valider. Le
parcours visuel est une adaptation Gull, pas une preuve de parité pixel par
pixel avec chaque écran de LIBRARY.

Le packaging est défini dans [ADR-0017](../architecture/ADR-0017-deployable-mvp-packaging.md) :
ports API/web/PostgreSQL alignés sur 3000/3001/5432, démarrage conjoint des
workspaces, image web standalone non-root et migration DB toujours explicite.

Le 22 novembre 2026, après l'alignement React/Playwright et du lanceur
standalone, `npm run build` passe (96 fichiers JS API et build Next),
les 7 tests web, 2 E2E mock, 48 tests PostgreSQL d'intégration et 2 E2E
API réelle passent. Les images API, migration et
web sont construites; le conteneur web read-only/non-root sert la page et le
logo optimisé en HTTP 200. Un Compose jetable a appliqué les migrations
Knex actives sur PostgreSQL 16 et servi API/web en HTTP 200; ses ressources
et son volume ont ensuite été supprimés. L'E2E réel utilise un compte admin
synthétique, les routes réelles pour créer la commande, valide le CORS local,
le refus RBAC d'un rôle viewer, la réception rejouée et le solde Stock. Les
tests CORS de production, d'accessibilité et les scans Trivy restent ouverts.

**Statut :** audit LIBRARY terminé; shell Gull et cadre d'authentification
adaptés avec l'autorisation explicite du demandeur; MVP commandes/réceptions
et E2E local mock/réel validés. CORS production, l'accessibilité complète,
l'équivalence pixel par pixel et l'extension métier restent à valider.


### Procurement: formulaire de demande Web - 4 decembre 2026

Le formulaire reutilise le composant local `LibraryFormPanel` (pattern LayoutCard adapte), `TextField`, `TextAreaField`, `SelectField` et les boutons de la bibliotheque SIGASP. Il propose des lignes dynamiques, le lien optionnel au produit catalogue actif, une unite verrouillee lorsque le produit fixe l'unite, les decimales en texte et la cle idempotente. Cela ne declare pas la parite de l'ensemble de LIBRARY. E2E mock cible et E2E API/PostgreSQL reel qualifie; aucune route, migration ou regle de donnees n'a ete ajoutee.


## Procurement - offre et attribution (6 decembre 2026)

Les composants LIBRARY reutilisables couvrent la saisie de l'offre et la confirmation d'attribution. Le formulaire garde les prix decimaux comme chaines; l'attribution exige une confirmation accessible, une permission serveur et une cle d'idempotence. La suite mock et l'E2E PostgreSQL reel valident les deux mutations et le rafraichissement.

### Finance Web - paiement et contre-ecriture (6 decembre 2026)

Les ecrans reutilisent `LibraryFormPanel` et les controles partages de LIBRARY. La creation conserve les montants en texte decimal et utilise la route et permission existantes; une contre-ecriture exige un motif et une confirmation accessible. Le test E2E navigateur/API contre PostgreSQL 16 a valide le paiement, sa contre-ecriture, ainsi que les filtres de comptes actifs/inactifs : 14/14. Suite mock : 37/37. Integration PostgreSQL tentee sur un conteneur temporaire mal initialise et non retenue comme preuve (17 echecs, 12 passes, 21 ignores); une execution qualifiee anterieure etait 50/50.


### Qualification Workflow + Finance (6 decembre 2026)

Les nouveaux formulaires reutilisent `LibraryFormPanel` et les champs UI partages. Les definitions Workflow, comptes et journaux Finance restent immuables; aucun edit/delete n'est ajoute. La comptabilisation compare les totaux en BigInt exact et preserve les montants texte. Le serveur verifie toutes les transitions, permissions, eligibilites et l'idempotence. L'affectation exige encore l'UUID du responsable faute de route de recherche. E2E mock cible Workflow 1/1 et Finance 1/1, suite complete 39/39; tests client Web 37/37. E2E navigateur/PostgreSQL reel reste a executer pour cette tranche.

### Commandes Offline - 6 decembre 2026

L'ecran reutilise les panneaux et champs Library pour enregistrer un terminal. La liste expose la revocation avec confirmation, et l'outbox l'acquittement jusqu'au dernier ID charge avec confirmation. Les permissions conditionnent les commandes; l'API demeure l'autorite. E2E cible 1/1 et tests client 37/37. Aucun endpoint ou schema n'a change. La creation d'un lot de synchronisation reste a concevoir par type de commande; les payloads Stock, Procurement et Finance sont specifiques et ne doivent pas etre inventes.

## Procurement Web - acceptation d'ecart facture (6 decembre 2026)
Le detail facture expose l'acceptation uniquement lorsque le statut est exception_pending et l'instance Workflow liee approuvee, et si la permission dediee est presente. Une confirmation explicite precede le POST existant. L'API valide encore les conditions dans la transaction et demeure autorite. E2E mock cible 1/1; aucune modification de schema, route ou OpenAPI. E2E PostgreSQL reel non execute.

## Stock Web - mouvements (6 decembre 2026)
Le formulaire LIBRARY consomme les routes existantes, preserve la quantite entiere, transmet une cle UUID d'idempotence, exige le motif et expose le lot uniquement pour les produits suivis. Les controles de stock disponible, produit/emplacement actifs, idempotence et lot valide restent serveur. E2E cible 1/1, Web 38/38; aucune migration ou modification OpenAPI.

Qualification combinee (6 decembre) : E2E mock 41/41, tests API client/Web 38/38, build, check:no-ts, audit npm zero finding et diff check passes. Ces resultats ne remplacent pas l'E2E PostgreSQL reel des nouvelles mutations.

## UI/UX Auth - cycle de vie des cles API (6 decembre 2026)
Les panneaux LIBRARY reutilisables permettent la creation des scopes choisis dans les permissions actuelles, revalidation password+MFA, secret visible une fois puis efface en memoire, et revoke avec step-up+confirmation. Le tableau conserve uniquement des metadonnees. E2E mock 1/1 et suite Web 39/39; preuve PostgreSQL reelle restante.

Réqualification API Keys Web — 6 décembre 2026 : création et révocation mockées conformes à l'ADR avec secret une fois; suite complète 42/42, tests Web 39/39, API unit 85/85 et build passent. Le premier rerun a révélé une seule attente E2E obsolète (l'ancienne UI devait être consultative); le test vérifie maintenant lectures GET, métadonnées sans secret et actions présentes. Les commandes Auth de mutation restent à qualifier contre PostgreSQL réel.

## Procurement Web - création de facture fournisseur (13 décembre 2026)
Le formulaire réutilise les patterns et champs LIBRARY, charge commandes et lignes, préserve les decimal strings, génère une clé idempotente stable pour les répétitions du même payload et offre les définitions `SUPPLIER_INVOICE` accessibles. Le rapprochement exact, les quantités réceptionnées, les conflits et l'écriture d'instance Workflow sont toujours contrôlés en transaction par l'API. E2E création ciblé 1/1; suite mock 43/43; tests Web 39/39; aucune validation navigateur/PostgreSQL réelle du nouveau parcours.

## UI/UX Auth - provisionnement utilisateur (13 décembre 2026)
Le formulaire reprend `LibraryFormPanel` et les champs SIGASP; l'accès nav et l'écran sont filtrés par `users:create`. Le rôle est limité au catalogue de sept valeurs de l'API, le mot de passe initial doit être confirmé et l'API n'est appelée qu'en cas d'égalité. Après création, les champs sont vidés et le mot de passe est affiché une fois en mémoire pour la remise hors bande, puis effacé explicitement, après 60 secondes ou à la navigation. L'écran précise que l'application n'envoie aucun courriel. E2E ciblés création/RBAC et mismatch/no request passent; suite Web 40/40. Répertoire/liste utilisateur et qualification PostgreSQL navigateur non fournis.

### R�pertoire utilisateurs
Le Web consomme `GET /auth/users` (permission `users:read`) et affiche les m�tadonn�es du tenant courant avec recherche, �tat actif et pagination serveur. Aucun hash de mot de passe ou secret n�est expos�. Cette vue utilise `DataTable`, `PaginationControls` et `LibraryFormPanel`; elle compl�te le formulaire de cr�ation. Le filtre et la pagination sont g�r�s par l�API sous contexte RLS tenant.

Qualification r�elle du r�pertoire utilisateurs (13 d�cembre 2026) : apr�s 26 migrations PostgreSQL 16, l'E2E r�el v�rifie GET tenant-scoped, affichage UI, recherche par nom, RBAC `users:read`, r�les retourn�s et exclusion du hash (15/15). Les formulaires domaines ont �t� valid�s sur API r�elle; les s�lecteurs d'automatisation sont limit�s aux panneaux et tableaux nomm�s pour �viter les collisions de labels.

## Addendum - formulaire de synchronisation Offline (13 decembre 2026)
Le parcours batch utilise les panneaux/formulaires et tableaux reutilisables issus de LIBRARY-v0.1.0. Les commandes restees autorisees sont filtrees selon RBAC et le resultat affiche par operation. Le JSON metier demeure fourni par le terminal, car ses payloads suivent trois contrats domaines distincts; l'API les valide. Le navigateur ne persiste pas le lot dans localStorage.