# ADR-0016 — Frontend web SIGASP : accès API et session

## Addendum — Gestion des référentiels Stock (3 décembre 2026)

Le Web expose la création, le PATCH avec `expectedVersion` et le DELETE logique
des produits, entrepôts et emplacements via les contrats Stock versionnés.
Les permissions dédiées sont contrôlées côté API. Les codes/SKU ne sont pas
éditables; les mouvements restent append-only. Les règles de désactivation
(solde positif et dépendances d'emplacement) sont imposées par le service dans
une transaction tenant-scoped. Cette décision n'ouvre pas les mutations des
domaines Finance, transferts ou workflow.

Statut : adopté pour le MVP web sous délégation explicite du demandeur.

## Contexte

Le parcours Next.js doit utiliser l'API NestJS et ses contrats existants.
L'API expose une authentification Bearer avec refresh token rotatif; elle ne
fournit pas de session web par cookie ni de Backend-for-Frontend. Le contrat
de réception Procurement est append-only et ne permet pas de modifier ou
supprimer une réception.

## Décisions

- Le navigateur appelle directement les routes NestJS existantes. La base URL
  est configurée avec `NEXT_PUBLIC_SIGASP_API_URL`, qui n'est pas un secret.
- Les jetons d'accès et de refresh restent dans des champs privés du client API,
  en mémoire seulement. Ils ne sont écrits ni dans `localStorage`,
  `sessionStorage` ni dans des cookies. Un rechargement demande une nouvelle
  connexion.
- Les requêtes n'envoient pas de cookies. Une rotation concurrente de refresh
  partage une seule requête; une réponse 401 protégée est retentée une fois.
- L'UI peut masquer les actions selon les permissions reçues, mais seul le
  serveur autorise les opérations et contrôle tenant, RBAC et règles métier.
- Le périmètre UI MVP comprend la consultation des commandes, du détail et de
  l'historique, puis la création d'une réception via
  `POST /procurement/orders/:id/receipts`. L'extension Stock est strictement
  consultative : listes paginées des entrepôts et emplacements filtrables par
  activité via `GET /stock/warehouses` et `GET /stock/locations`, catalogue
  filtrable via `GET /stock/products`, journal via `GET /stock/movements` et solde global via
  `GET /stock/products/:productId/balance`, tous protégés par `stock:read`.
  L'extension Transferts est également consultative : liste paginée filtrable
  par statut via `GET /transfers`, puis détail et lignes via `GET /transfers/:id`,
  protégés par `transfers:read`. Elle affiche les identifiants fournis par le
  contrat sans enrichissement inter-module; aucune création, exécution ou
  annulation n'est exposée dans le Web. L'extension Workflow est consultative :
  définitions via `GET /workflows/definitions`, échéances via
  `GET /workflows/overdue`, puis état et historique via
  `GET /workflows/instances/:id`, protégés par `workflow:read`. Elle ne
  déclenche aucune transition, affectation, délégation ni notification.
  L'extension Lots est consultative : liste paginée filtrée via `GET /lots`
  et solde tenant/localisé via `GET /lots/:lotId/balance`, protégés par
  `lots:read`. Elle n'expose ni création ni rappel.
  L'extension Finance est consultative : comptes, budgets, journaux et
  paiements, avec filtres et détails via les routes GET existantes, sous les
  permissions Finance de lecture dédiées. Elle restitue les montants décimaux
  fournis par l'API sans calcul monétaire dans le navigateur et n'expose
  aucune création, publication, paiement ni contre-écriture.
  L'extension Offline est consultative : terminaux visibles via
  `GET /offline/devices` et événements non acquittés d'un terminal appartenant
  à l'utilisateur via `GET /offline/outbox`, sous `offline:sync`. Elle ne
  déclenche ni synchronisation, enregistrement/révocation d'appareil ni
  acquittement d'événement.
  Le répertoire Auth consulte les métadonnées paginées des clés API via
  `GET /auth/api-keys`, sous `api-keys:manage`; le secret bearer et son hash
  n'y sont jamais renvoyés ou affichés. L'écran n'expose ni création ni
  révocation.
  Il consulte aussi `GET /auth/mfa/policy` sous `auth:mfa:manage` pour afficher
  les rôles soumis à l'enrôlement MFA obligatoire. Cette surface ne propose
  aucune modification de politique.
  La file de récupération MFA consulte `GET /auth/mfa/recovery-requests` sous
  `users:mfa:recover`; elle affiche uniquement les demandes non expirées en
  attente d'un autre administrateur, conformément au plafond et au filtrage
  serveur. L'écran reste en lecture seule : il ne demande ni n'approuve un
  reset. La vérification d'identité hors bande demeure obligatoire; la
  référence de dossier seule ne constitue pas une preuve d'identité.
  La page « Mon accès » consulte `GET /auth/me` sous `auth:read` et affiche
  uniquement le principal courant, ses rôles et ses permissions effectives.
  Elle ne lit ni ne restitue de jeton ou de secret et ne modifie pas la session.
  La page « État des services » interroge à la demande la route publique
  `GET /health`; elle affiche l'état API, PostgreSQL et l'uptime contractuel.
  Elle ne transmet pas le Bearer, ne sonde pas périodiquement et n'expose aucun
  détail de connexion. En cas de réponse HTTP 503, elle affiche une erreur
  accessible et ne conserve pas un état de succès périmé. Le parcours
  Playwright mobile vérifie aussi la navigation vers cet écran à 320 px et
  l'absence de débordement horizontal. Les libellés, valeurs, bouton et focus
  clavier du diagnostic sont contrôlés par les seuils E2E ciblés; cela ne vaut
  pas une revue WCAG complète.
  Les tableaux Finance gardent leur défilement horizontal dans leur conteneur
  à 320 px afin d'éviter l'élargissement de la page entière.
  Le formulaire de réception reste utilisable à 320 px via la navigation
  mobile; l'E2E vérifie l'absence de débordement et le POST contractuel mocké.
  Les contrats OpenAPI restent la source de vérité pour les routes existantes.
  Décision d'extension MVP approuvée le 3 décembre 2026 : le répertoire
  fournisseurs expose PATCH versionné et DELETE sémantiquement limité à la
  désactivation, avec permissions dédiées, audit transactionnel et conservation
  des références historiques. La migration forward-only ajoute `version` et
  `updated_at`; aucun effacement physique n'est permis. Toute autre mutation Web
  reste à concevoir domaine par domaine et doit préserver ses invariants.
- La consultation Web Procurement couvre aussi les factures fournisseurs :
  liste filtrable par commande et statut via `GET /procurement/invoices`, puis
  détail des lignes, prix commandé/facturé et état d'approbation via
  `GET /procurement/invoices/:id`, sous `procurement:invoices:read`. Les
  montants décimaux sont rendus tels que reçus; le Web ne crée pas de facture
  et ne déclenche pas l'acceptation d'un écart.
- La consultation Web Procurement couvre les demandes d'achat et les offres :
  liste filtrable par état/code/titre via `GET /procurement/requests`, détail
  via `GET /procurement/requests/:id` et comparaison via
  `GET /procurement/requests/:id/quote-comparison`, tous sous
  `procurement:read`. Les montants décimaux sont restitués tels que renvoyés
  par PostgreSQL; le Web ne crée pas de demande, ne dépose pas d'offre et ne
  l'attribue pas.
- Le répertoire Web des fournisseurs consulte `GET /procurement/suppliers`
  sous `procurement:read`, avec pagination, recherche par code/nom/e-mail et
  filtre d'activité; aucune création ou modification n'est exposée. Le
  contrat, la table et les règles tenant/RLS existants sont réutilisés.
- L'historique des réceptions d'une commande est paginé dans l'écran
  Procurement avec `GET /procurement/receipts?page=&pageSize=&purchaseOrderId=`,
  sous `procurement:receipts:read`. La lecture reste bornée au contrat existant;
  aucune mutation, route ou permission supplémentaire n'est ajoutée.
- Sur confirmation explicite du demandeur du 22 novembre 2026 qu'il détient les
  droits sur Gull et ses assets, le shell et le cadre d'accès sont adaptés à
  l'UI Gull. Le logo, Nunito et les fonds d'authentification Gull autorisés
  peuvent être transférés. Cette adaptation conserve les routes SIGASP,
  l'authentification/MFA SIGASP et le client API décrit ici; elle n'importe ni
  Prisma, ni routes, ni logique métier LIBRARY.

## Conséquences et limites

- L'origine web doit figurer dans l'allowlist CORS de l'API. L'URL publique
  doit être définie avant le build Next de production.
- La session disparaît au rechargement, ce qui réduit la persistance mais
  impose une nouvelle connexion.
- Un script injecté dans la page pourrait utiliser les jetons tant que la
  session est active. `apps/web/proxy.js` crée un nonce aléatoire par requête,
  transmet la CSP au rendu Next.js et limite `connect-src` à l'origine API
  configurée. En production, `script-src` n'autorise ni scripts inline ni
  `eval`; le nonce est propagé aux scripts et styles Next.js. Les directives
  incluent aussi `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'` et `frame-ancestors 'none'`. `RootLayout` attend
  `connection()` afin que toutes les routes utilisant ce nonce soient rendues
  dynamiquement. En développement seulement, `unsafe-eval` et les styles
  inline sont autorisés pour la compatibilité Next/Turbopack.
- Les trois logos décoratifs utilisent des éléments `img` natifs plutôt que
  `next/image`, qui générait un attribut inline `style="color:transparent"`
  bloqué par `style-src` sans nonce.
- Le rendu dynamique désactive le prérendu statique et la mise en cache CDN par
  défaut; la charge SSR et la politique de cache du reverse proxy restent à
  mesurer/configurer. Ne pas mettre en cache une réponse HTML avec son nonce.
  La CSP est une défense en profondeur, pas une preuve d'absence de XSS : les
  jetons restent utilisables par du code autorisé pendant la session. Les E2E
  locaux vérifient nonce par réponse, origine API autorisée et absence de
  violations navigateur; CORS/TLS et la validation XSS restent à faire dans
  l'environnement cible.
- Treize tests Playwright utilisent une API simulée pour les parcours UI/MFA,
  Procurement (fournisseurs, demandes/offres et factures), Stock, Transferts,
  Workflow, Lots, Finance et Offline en lecture seule; ils couvrent aussi les
  erreurs d'authentification.
  Trois tests séparés démarrent le web et NestJS contre PostgreSQL 16 jetable :
  un compte administrateur de test crée une commande via les routes existantes,
  puis le navigateur enregistre et rejoue une réception; le rôle
  `STOCK_VIEWER` reçoit un refus RBAC sur Procurement, consulte le catalogue,
  le journal et un solde Stock réels, ainsi que la liste et le détail des
  transferts; la consultation réelle Workflow vérifie également l'état vide
  des échéances. Le navigateur `ORG_ADMIN` consulte également les demandes
  d'achat et la comparaison des offres par GET sous `procurement:read`, sans
  mutation. Le rôle `FINANCE_VIEWER` consulte comptes, budgets, journaux,
  paiements et détails réels; le parcours vérifie l'absence de requêtes
  d'écriture Finance. Il ne voit pas les liens Procurement.
  Les comptes et données sont synthétiques et propres à la base jetable.
- Le shell adapté inclut les variantes latérale, compacte et horizontale, la
  recherche clavier, les menus, RTL et le tiroir mobile. Les tests mock et
  réels couvrent séparément les principaux parcours; ils ne démontrent ni la
  parité pixel par pixel ni l'accessibilité complète.
- Les E2E mock vérifient l'initialisation du focus et le confinement
  Tab/Shift+Tab dans la recherche et le tiroir mobile, le retour au déclencheur
  à la fermeture, y compris pour le menu de compte fermé avec Échap, et la
  hiérarchie des titres Connexion/MFA. Le contrôle Playwright parcourt aussi
  les nœuds texte rendus, champs et placeholders dans les états visités de
  connexion, MFA, shell, commande et réception; il applique 4,5:1 au texte
  courant et 3:1 au grand texte, exige au moins une mesure exploitable et
  échoue sur tout ratio inférieur. Il ignore les éléments dont le rendu
  dépend d'une image ou d'une opacité de groupe que le calcul CSS ne peut pas
  déterminer fiablement. Les gris insuffisants `#98a2b3` et le placeholder
  `#87979d` ont été remplacés par `#667085` dans les textes concernés. Ces
  contrôles partiels ne valent pas revue WCAG complète, test lecteur d'écran
  ou audit de toutes les combinaisons de contraste. Le 1er décembre 2026,
  l'E2E vérifie aussi le contraste calculé des indicateurs de focus clavier
  globaux et du champ de recherche (minimum 3:1 sur les surfaces testées).
  `--color-focus` est passé de `#65a30d` (2,91:1 sur le canevas) à `#4d7c0f`;
  le champ de recherche remplace son outline supprimé par un anneau inset
  visible sur son conteneur `:focus-within`.
  Les erreurs sont exposées avec `role="alert"` et les succès avec
  `role="status"`; aucun `aria-live="polite"` explicite ne remplace la
  sémantique assertive implicite du rôle alert. L'E2E vérifie ces rôles dans
  le DOM, mais ne remplace pas un test avec lecteur d'écran.
- Le client API invoque `fetch` avec `globalThis` comme receiver afin de
  préserver le comportement natif navigateur; une régression unitaire couvre
  ce contrat, et les E2E Playwright couvrent la connexion effective.
- Une revue statique locale du workspace MVP n'a trouvé ni sink HTML brut, ni
  `eval`, ni URL de navigation contrôlée par une valeur API dans les parcours
  Auth/Procurement et Stock consultatif. Les valeurs dynamiques observées sont
  rendues comme texte React; les chemins d'API utilisent des identifiants encodés et
  les liens/UI restent constants. Cette vérification ciblée ne remplace pas
  une revue XSS exhaustive ni les contrôles CORS/TLS de l'environnement cible.
- Le test navigateur vérifie l'en-tête CORS pour `localhost:3101` vers l'API
  locale `127.0.0.1:3100`. Cela ne valide pas les origines, certificats TLS,
  comptes ni permissions de production; cet ADR ne constitue pas un GO
  production.
- Le 1er décembre 2026, les tests Web Node passent 13/13, les E2E mock 9/9,
  le build et `check:no-ts` passent. Les 24 migrations actives ont été appliquées
  explicitement à PostgreSQL 16 jetable; les 48 tests d'intégration et les
  trois E2E réels passent. Le parcours vérifie CORS local, refus RBAC,
  persistance et rejeu idempotent de la réception, les lectures Stock et
  Transferts et Lots sous `STOCK_VIEWER`, la consultation Workflow et Finance
  sous `FINANCE_VIEWER`, ainsi que les GET Offline des terminaux et de l'outbox
  sous `ORG_ADMIN`.
- Aucun changement de schéma, migration, route API ou contrat OpenAPI n'est
  introduit par ce parcours.
- Extension factures fournisseurs : `npm run test:web` passe 14/14,
  `npm run test:e2e:web` 10/10 et `npm run test:e2e:web:real` 3/3 sur
  PostgreSQL 16 jetable après application des 24 migrations actives. Le
  parcours réel crée une facture de fixture via l'API admin, puis vérifie que
  le navigateur ne réalise que des GET pour la liste filtrée et le détail;
  `STOCK_VIEWER` ne voit pas le lien et ne déclenche aucune lecture facture.
  `npm run build` et `npm run check:no-ts` passent également. Les routes et
  schémas OpenAPI existaient déjà; aucun contrat, table ni migration n'a été
  ajouté.
- Extension demandes d'achat/offres (2 décembre 2026) : tests Web 15/15,
  E2E mock 11/11 et E2E réels 3/3 sur PostgreSQL 16 jetable après application
  des 24 migrations actives. La liste filtrée, le détail et la comparaison
  sont lus via les routes GET existantes sous `procurement:read`; l'interface
  ne crée pas de demande, ne dépose ni n'attribue d'offre. Aucune route,
  migration ou table n'a été ajoutée. Validation locale uniquement.
- Extension répertoire fournisseurs (2 décembre 2026) : tests Web 16/16,
  E2E mock 12/12, suite PostgreSQL 48/48 et E2E réels 3/3 après application
  des 24 migrations actives sur une base PostgreSQL 16 jetable. Les tests
  vérifient la recherche, les états actif/inactif, le GET réel sous
  `procurement:read` et le refus API/UI pour `STOCK_VIEWER`. Le double
  traitement du filtre HTTP a été corrigé en séparant le schéma de saisie du
  schéma normalisé du service; les paramètres OpenAPI restent inchangés.
  Aucun endpoint, table ou migration n'a été ajouté. Validation locale
  uniquement, non certifiée production.
- Pagination de l'historique des réceptions (2 décembre 2026) : tests Web
  17/17 et E2E mock 13/13; l'E2E réel passe 3/3 sur PostgreSQL 16 jetable après
  les 24 migrations actives. Le navigateur parcourt page 1/2 puis page 2/2
  avec `purchaseOrderId` et n'émet que des GET; l'E2E réel vérifie la réception
  créée dans l'historique. Aucun contrat, endpoint, schéma SQL ou migration
  n'a changé. Le conteneur temporaire sans volume a été supprimé et le stack
  local persistant n'a pas été utilisé.
- Répertoire Stock des entrepôts (2 décembre 2026) : l'écran `stock:read`
  consulte `GET /stock/warehouses` avec pagination et filtre d'activité; les
  champs de réponse existants `is_active` et `created_at` sont rendus tels que
  contractuels. Les tests Web passent 17/17, les E2E mock 13/13 et les E2E
  réels 3/3 sur PostgreSQL 16 jetable après les 24 migrations actives. Le rôle
  `STOCK_VIEWER` vérifie le GET et le filtre inactif, sans écriture. Aucun
  endpoint, permission, schéma SQL ou migration n'a changé; le conteneur
  temporaire tmpfs a été supprimé et le stack local persistant n'a pas été
  utilisé.
- Répertoire Stock des emplacements (3 décembre 2026) : l'écran `stock:read`
  consulte `GET /stock/locations` avec pagination et filtre d'activité; il
  restitue l'entrepôt, le code, le nom, le type physique/virtuel, le statut et
  la date selon les champs du contrat existant. Tests Web 17/17, E2E mock
  13/13 et E2E réels 3/3 après les 24 migrations actives sur PostgreSQL 16
  jetable; `STOCK_VIEWER` vérifie le GET filtré et l'absence d'écriture. Aucun
  endpoint, permission, schéma SQL ou migration n'a changé; le conteneur tmpfs
  a été supprimé et le stack local persistant n'a pas été utilisé.
- Répertoire Auth des clés API (3 décembre 2026) : l'écran `api-keys:manage`
  consulte `GET /auth/api-keys` avec les paramètres contractuels `page` et
  `limit`; il restitue seulement le nom, les permissions et les horodatages
  créés/expiration/utilisation/révocation. Tests Web 18/18, E2E mock 15/15 et
  E2E réels 3/3 sur PostgreSQL 16 jetable après les 24 migrations actives.
  `ORG_ADMIN` vérifie la lecture et `STOCK_VIEWER` reçoit 403 sans requête UI;
  les réponses testées n'exposent ni secret ni hash. Aucun endpoint,
  permission, schéma ou migration n'a été ajouté; aucune création/révocation
  n'est proposée. Qualification locale seulement.
- Principal Auth Web (3 décembre 2026) : la page `auth:read` consulte
  `GET /auth/me` et restitue l'identité, les rôles et les permissions effectives
  du principal courant. `npm run test:web` passe 24/24 et les E2E mock 21/21
  dans une copie isolée avec build standalone; le contrôle sans permission ne
  déclenche aucune requête. Les cinq E2E réels sont découverts, mais ne sont
  pas exécutés faute d'environnement PostgreSQL explicitement jetable. Aucun
  endpoint, permission, schéma ou migration n'a été ajouté.
- Disponibilité Web (3 décembre 2026) : la page « État des services » lance
  `GET /health` uniquement après action explicite; elle affiche les états API
  et PostgreSQL ainsi que l'uptime, sans Bearer ni polling. Les tests Web
  vérifient le contrat public et l'absence de requêtes automatiques.
- Erreur de disponibilité Web (3 décembre 2026) : un E2E mock vérifie qu'une
  réponse HTTP 503 déclenche un message explicite avec `role="alert"`, masque
  les données de succès et réactive le bouton de contrôle. Aucune route,
  permission, donnée ou migration n'est ajoutée.
- Affichage mobile de l'état des services (3 décembre 2026) : Playwright valide
  la navigation mobile vers l'écran à 320 px, l'absence de débordement
  horizontal et le GET manuel réussi.
- Accessibilité ciblée du diagnostic (3 décembre 2026) : Playwright vérifie
  le contraste mesurable du contenu à 320 px, le focus visible du bouton et
  son activation clavier pour déclencher `GET /health`; ces assertions ne
  remplacent pas un test lecteur d'écran.
- Tableaux Finance sur mobile (3 décembre 2026) : l'E2E vérifie qu'à 320 px
  le tableau reste défilant dans son conteneur et que la page n'a pas de
  débordement horizontal. Aucun endpoint, permission ou rendu métier n'est
  modifié.
- Réception Procurement mobile (3 décembre 2026) : l'E2E mock ouvre les
  commandes depuis le menu mobile, sélectionne une commande et enregistre une
  réception conforme sans débordement de page; cela ne valide pas le POST
  contre PostgreSQL réel.
- Défilement des tableaux Web (3 décembre 2026) : l'E2E mock parcourt les
  tableaux rendus à 320 px et vérifie que chacun déborde horizontalement dans
  son conteneur `.table-scroll` avec `overflow-x: auto`, sans débordement du
  document. Cette vérification ciblée ne constitue pas un audit responsive
  complet; aucun contrat API, permission ou schéma n'est modifié.
- Sémantique accessible des tableaux (3 décembre 2026) : l'E2E mock vérifie
  les légendes accessibles et les cellules d'en-tête non vides avec
  `scope="col"` sur les tableaux rendus. Ce contrôle DOM ciblé ne remplace pas
  un essai lecteur d'écran ni une revue WCAG complète.
- Limites responsive du shell (3 décembre 2026) : un E2E vérifie l'absence
  de débordement horizontal aux largeurs 640, 641, 900 et 901 px, ainsi que
  l'affichage du déclencheur de navigation jusqu'à 900 px inclus. Ces points
  couvrent les frontières CSS existantes, pas une revue responsive exhaustive.

- Commandes Offline Web (6 decembre 2026) : les POST existants d'enregistrement et de revocation des terminaux et d'acquittement outbox sont disponibles dans l'UI avec masquage par permission et confirmation avant mutation. L'API reste l'autorite; aucun contrat OpenAPI ni schema n'est modifie. La synchronisation de commandes doit respecter le payload et les regles de chaque domaine.

- Acceptation d'ecart Procurement Web (6 decembre 2026) : l'action est exposee
  uniquement pour le statut pending avec workflow lie approuve et permission
  dediee, suivie d'une confirmation. Le service API revalide les invariants en
  transaction; l'UI n'est pas autorite. Aucun contrat ou schema ne change.

- Saisie mouvement Stock Web (6 decembre 2026) : UI sur POST append-only
  existant, cle idempotente par contenu saisi, lot demande si le produit le
  requiert. L'API et PostgreSQL demeurent autorite pour solde, concurrence,
  idempotence et validite des referentiels; aucune API/schema n'est ajoutee.

- Administration de cles API par le Web (6 decembre 2026) respecte les routes et
  invariants ADR-0009: scopes bornes aux permissions de l'utilisateur, revalidation
  mot de passe/MFA et secret bearer ephemere dans l'etat local de formulaire.

Addendum API Keys Web — 6 décembre 2026 : routes `POST /auth/api-keys` et `POST /auth/api-keys/:id/revoke` existantes exposées depuis le répertoire Web; Auth reste autorité pour rôle, permissions/scopes, mot de passe, MFA et transaction. Le secret de création est volatile et affiché une fois; aucun schéma ni route nouvelle. Qualification mock locale 42/42, Web 39/39; PostgreSQL réel et CI distante non vérifiés.

Addendum Procurement invoice Web (13 décembre 2026) : le client Web réutilise `POST /procurement/invoices` existant, ne définit aucune nouvelle sémantique HTTP et laisse l'API valider l'autorisation, les reçus, l'idempotence et le Workflow d'exception sous transaction. E2E mock 43/43; PostgreSQL réel encore ouvert.

Addendum Auth user provisioning Web (13 décembre 2026) : `POST /auth/users` existant réutilisé; restriction client `users:create` complète la garde RBAC serveur, sans la remplacer. Le client applique le schéma des rôles connu, n'envoie pas les champs si confirmation de mot de passe incorrecte et efface l'entrée après succès. Aucune nouvelle sémantique API; aucune invitation courriel.

Addendum r�pertoire utilisateurs Web/API (13 d�cembre 2026) : la vue lit `GET /auth/users` sous `users:read`; le contr�leur d�l�gue au service et repository, lequel utilise la transaction tenant-scoped en lecture seule. Le contrat ne divulgue que les m�tadonn�es du compte et les r�les. Aucun changement de session, d'authentification ou de sch�ma. La permission d'interface n'est qu'une aide UX; RBAC serveur reste obligatoire.

Addendum qualification r�elle Auth Web � 13 d�cembre 2026 : `users:read` est valid� de bout en bout sur une base PostgreSQL �ph�m�re; l'E2E navigateur consomme un compte jetable via la m�me API, filtre la recherche et confirme l'absence de champ `password_hash`. Les formulaires mont�s dans le shell partagent certains labels; les tests doivent cibler leurs r�gions accessibles explicites.

## Addendum - synchronisation Offline par lot (13 decembre 2026)
Le Web permet de coller/importer un lot produit par un terminal et de le soumettre a POST /offline/sync. Il n'invente pas les mutations domaines: l'API reste autorite pour les schemas, permissions, idempotence, sequence et transactions. Le formulaire conserve le lot en memoire et le verrouille apres envoi afin que la reprise renvoie les memes identifiants et le meme contenu. lastReservedSequence est expose par GET devices comme metadonnee de lecture existante; aucune migration n'est necessaire.

## User directory CRUD addendum (17 December 2026)

The Web directory now supports changing display name and active state through PATCH /auth/users/:userId. users:update is granted to ORG_ADMIN. Mutations include expectedVersion; email and roles remain immutable. Deactivation revokes active sessions and refresh tokens. Self-deactivation and removal of the last active tenant administrator are denied. Server-side RLS, RBAC and audit remain authoritative. This MVP policy follows the user's explicit authorization to define missing CRUD rules and is subject to production policy review.
