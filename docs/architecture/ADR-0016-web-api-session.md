# ADR-0016 — Frontend web SIGASP : accès API et session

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
- Le premier périmètre UI est la consultation des commandes, du détail et de
  l'historique, puis la création d'une réception via
  `POST /procurement/orders/:id/receipts`. Aucune route PATCH/DELETE ou
  mutation non exposée n'est ajoutée.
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
- Deux tests Playwright utilisent une API simulée pour les parcours UI/MFA.
  Deux tests séparés démarrent le web et NestJS contre PostgreSQL 16 jetable :
  un compte administrateur de test crée une commande via les routes existantes,
  puis le navigateur enregistre et rejoue une réception; le rôle
  `STOCK_VIEWER` reçoit un refus RBAC et n'affiche pas les actions Procurement.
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
  ou audit de toutes les combinaisons de contraste.
- Le client API invoque `fetch` avec `globalThis` comme receiver afin de
  préserver le comportement natif navigateur; une régression unitaire couvre
  ce contrat, et les E2E Playwright couvrent la connexion effective.
- Une revue statique locale du workspace MVP le 24 novembre n'a trouvé ni sink
  HTML brut, ni `eval`, ni URL de navigation contrôlée par une valeur API dans
  les parcours Auth/Procurement. Les valeurs dynamiques observées sont rendues
  comme texte React; les chemins d'API utilisent des identifiants encodés et
  les liens/UI restent constants. Cette vérification ciblée ne remplace pas
  une revue XSS exhaustive ni les contrôles CORS/TLS de l'environnement cible.
- Le test navigateur vérifie l'en-tête CORS pour `localhost:3101` vers l'API
  locale `127.0.0.1:3100`. Cela ne valide pas les origines, certificats TLS,
  comptes ni permissions de production; cet ADR ne constitue pas un GO
  production.
- Le 22 novembre 2026, les 24 migrations actives ont été appliquées
  explicitement à PostgreSQL 16 jetable; les 48 tests d'intégration et les
  deux E2E réels passent. Le parcours vérifie CORS local, refus RBAC,
  persistance et rejeu idempotent de la réception, ainsi que le solde Stock.
- Aucun changement de schéma, migration, route API ou contrat OpenAPI n'est
  introduit par ce parcours.
