# Rapport — P02 / backend et données

- Date UTC : 2026-11-19T19:05:30Z
- Agent : A2
- Commit SHA : `2978373531a605e85e6c0cab87456208dc63ac47`
- Branche : master
- Périmètre : Route Handlers, services métier, Prisma, migrations, contrats
- Exclusions : aucun changement applicatif, aucune exécution live, aucune migration, aucun test exécuté pour P02

## Résumé exécutif

Le périmètre backend est principalement orienté owner-scope: les ressources personnelles utilisent l'identité de la session plutôt que les identifiants fournis par le navigateur. Les lectures/écritures vérifiées ne montrent pas de BOLA direct sur les modèles contacts, tâches, factures, calendrier, inbox ou chat.

La principale limite est le manque de preuve live: aucune base PostgreSQL n'a été démarrée ni aucune requête HTTP exécutée dans P02. Les conclusions ci-dessous distinguent défaut observé, risque plausible et décision métier non confirmée. P01 confirme que contacts n'expose que création/liste/détail, sans modification ni suppression, et que l'inscription publique reste un choix produit à confirmer.

## Méthode et commandes exécutées

| Contrôle | Commande | Exit code | Statut | Preuve/log |
|---|---|---:|---|---|
| Inventaire des Route Handlers | lecture glob/rg de `app/api/**/route.js` | 0 | PARTIAL | 18 handlers source |
| Schéma Prisma | lecture complète du fichier `schema.prisma` | 0 | PARTIAL | Modèles, relations, index, enum |
| Migrations | lecture des dossiers SQL Prisma | 0 | PARTIAL | 9 migrations actives |
| Validators/HTTP | lecture Zod et helper corps/origine | 0 | PARTIAL | Limites et ownership statiques |
| PostgreSQL live | aucune commande | - | BLOCKED | Aucune base jetable confirmée; éviter toute mutation d'une base partagée |
| Tests intégration | aucune commande | - | BLOCKED | Suites présentes mais non exécutées dans cette passe statique |

## Matrice des endpoints

| Domaine | Endpoint | Authn | Autorisation objet | Validation | Persistance |
|---|---|---|---|---|---|
| Santé | `GET /api/health` | Public | Aucun objet | Aucune | Aucun |
| Connexion | `POST /api/auth/login` | Public | Compte local | Zod + limite tentative | Session |
| Déconnexion | `POST /api/auth/logout` | Cookie | Session courante | Origin | Suppression session |
| Tâches | `GET/POST /api/tasks` | Session | Owner | Zod | Task |
| Tâches | `PATCH/DELETE /api/tasks/[id]` | Session | Owner + UUID | Zod | Task |
| Contacts | `GET/POST /api/contacts` | Session | Owner | Zod | Contact |
| Contacts | `GET /api/contacts/[id]` | Session | Owner | UUID | Contact |
| Calendrier | `GET/POST /api/calendar/events` | Session | Owner | Zod + dates | CalendarEvent |
| Calendrier | `GET/PATCH/DELETE /api/calendar/events/[id]` | Session | Owner | Zod + UUID | CalendarEvent |
| Factures | `GET/POST /api/invoices` | Session | Owner | Zod + Decimal | Invoice |
| Factures | `GET/PATCH /api/invoices/[id]` | Session | Owner | Zod + UUID | Invoice |
| Inbox | `GET/POST /api/messages` | Session | Sender/recipient | Zod | InboxMessage |
| Inbox | `GET /api/messages/[id]` | Session | Sender ou recipient | UUID | InboxMessage |
| Inbox | `PATCH /api/messages/[id]/read` | Session | Recipient | UUID | InboxMessage |
| Chat | `GET /api/chat/contacts` | Session | Utilisateurs actifs hors soi | Zod | User |
| Chat | `GET/POST /api/chat/conversations/[peerId]/messages` | Session | Participants actifs | Zod | ChatMessage |
| Panier | `GET/POST /api/cart` | Session | Owner | Zod | CartItem/Product |
| Panier | `PATCH/DELETE /api/cart/items/[id]` | Session | Owner + produit owner | Zod | CartItem |

## Constats

### BCK-001 — Montants factures acceptent plus de précision que le stockage

- Sévérité: P2
- Confiance: moyenne
- État: acceptation puis arrondi démontrés; conformité à la règle métier non confirmée
- Fichiers:
  - `apps/web/lib/invoices/validation.js:33,45,48`
  - `apps/web/app/api/invoices/route.js:13,20-21,86,95`
  - `apps/web/prisma/schema.prisma:126,131`
- Scénario reproductible non destructif:
  1. Utilisateur authentifié crée une facture sans lignes avec `amount=10.125`.
  2. Zod accepte un nombre avec plus de deux décimales.
  3. L'API convertit la valeur en `Decimal` puis `toFixed(2)`; le modèle impose `DECIMAL(12,2)`.
  4. Reproduire avec plusieurs valeurs `.1`, `.125`, `.126` et comparer la ligne comptable au total.
- Impact: l'entrée peut différer de la valeur persistée; défaut métier uniquement si la règle attend le rejet ou un autre arrondi.
- Cause: validation autorise toute précision, tandis que le stockage et le calcul utilisent deux décimales; aucune règle normative d'acceptation/rejet n'est fournie.
- Test à ajouter: intégration PostgreSQL avec valeurs bornes et tableau d'arrondi attendu à 2 décimales.
- Critère de clôture: choisir si les fractions de centime sont rejetées ou arrondies, documenter la règle et tester l'API ainsi que la persistance.

### BCK-002 — Aucun contrôle de stock atomique avec verrouillage métier

- Sévérité: P2
- Confiance: moyenne
- État: risque plausible
- Fichiers:
  - `apps/web/lib/products/cart-data.js:26-43`
  - `apps/web/prisma/migrations/20261111180000_cart_items/migration.sql`
- Scénario:
  1. Deux requêtes simultanées ajoutent le même produit à deux onglets.
  2. `addOwnedProductToCart` lit `stockStatus`, puis incrémente/insère dans une transaction Serializable.
  3. Le statut du stock n'est pas décrémenté ni verrouillé; il n'existe pas de modèle inventaire/stock quantité.
- Impact: risque de dépassement de la représentation métier si le statut reste `in_stock`, ou achat de produits déjà hors stock lors d'une mutation concurrente.
- Cause: `stockStatus` est une chaîne et non une quantité réservée/transactionnelle.
- Test: exécuter N ajouts en parallèle sur un produit limité puis vérifier la quantité unique 1–99 et le statut de stock.
- Critère de clôture: définir inventaire, réservation et comportement concurrent avant la RC panier/commande.

### BCK-003 — Absence d'idempotence sur les créations POST

- Sévérité: P2
- Confiance: moyenne
- État: risque plausible
- Fichiers:
  - `apps/web/app/api/tasks/route.js:47,57`
  - `apps/web/app/api/contacts/route.js:48,62`
  - `apps/web/app/api/calendar/events/route.js:36,50`
  - `apps/web/app/api/invoices/route.js:86,105`
  - `apps/web/app/api/messages/route.js:52,76`
  - `apps/web/app/api/chat/conversations/[peerId]/messages/route.js:55,75`
- Scénario: reconnexion timeout/rejouement après `201` entraîne un second POST si aucun identifiant d'idempotence n'est fourni.
- Impact: doublons de tâche, contact, événement ou message; factures protégées seulement par numéro dupliqué dans le même owner.
- Cause: aucun header/clé d'idempotence ni clé métier stable sur tous les POST.
- Test: rejouer exactement la même requête sans retry key et vérifier le contrat attendu.
- Critère de clôture: décider l'idempotence requise par domaine et appliquer une clé pour les mutations à effet non nul.

### BCK-004 — Inscription publique absente alors que le contrat historique suggère l'inscription

- Sévérité: P2
- Confiance: haute
- État: écart au contrat historique démontré; exigence produit non confirmée
- Fichiers:
  - `apps/web/app/(public)/register/page.js:6-23`
  - `apps/web/app/(public)/sessions/signup/page.js`
  - `apps/web/sessions-migration.test.mjs:46-52`
  - `TEMPLATE/docs/API-CONTRACTS.md:9`
- Scénario: utilisateur ouvre `/register`; seul un message demande un administrateur. Aucun `POST /api/auth/signup` n'existe.
- Impact: le self-service est indisponible; ce n'est un défaut que si l'inscription publique est requise pour le produit.
- Cause: l'écran cible et le test de migration indiquent un provisionnement ADMIN, contrairement au contrat historique qui décrit un signup public.
- Test: faire trancher le parcours attendu puis tester explicitement l'inscription autorisée ou son absence.
- Critère de clôture: décision produit enregistrée et contrat cible aligné; ne pas modifier le code avant cette décision.

### BCK-005 — Contrat de réponse Inbox sans DTO explicite

- Sévérité: P3
- Confiance: moyenne
- État: manque de preuve / vérification nécessaire
- Fichiers:
  - `apps/web/app/api/messages/[id]/route.js:19-21`
  - `apps/web/app/api/messages/route.js:28-30,83-85`
- Scénario: utilisateur participant lit un message; response inclut l'objet utilisateur via `include` avec `id/name`, pas d'e-mail ni de hash.
- Impact: seuls l'identifiant et le nom des participants sont exposés dans les relations; la conformité au contrat de réponse reste à confirmer.
- Cause: sélection Prisma intégrée à la réponse, sans DTO de transport distinct ou contrat documenté.
- Test: vérifier que les réponses API ne retournent que les champs attendus par le frontend.
- Critère de clôture: DTO/document de réponse approuvé.

## Contrôles positifs observables

- Les mutations vérifiées exigent une origine correspondante à `APP_URL` et une session active.
- Les routes owner-scope utilisent `ownerId: user.id` ou `senderId/recipientId`.
- Les mutations PATCH/DELETE vérifient l'ownership avant de modifier/supprimer.
- Zod et les helpers JSON bornent taille, structure et longueurs de beaucoup d'opérations.
- PostgreSQL impose des contraintes utiles: unicité facture `(owner_id, number)`, cascade de sessions, enum tâches, contrôle quantité panier et contrôle statut contact.
- Les mises à jour tâches utilisent une transaction pour update puis lecture.
- Inbox read utilise une transaction pour confirmer le recipient puis mettre à jour `readAt`.
- Les résultats de pagination utilisent `limit+1` et bornent offset/limit.

## Risques transverses

- Le schéma facture utilise `VARCHAR status` sans contrainte SQL, bien que Zod limite les statuts. BCK-001 couvre les devises; ajouter une contrainte DB des statuts serait défensif.
- `Product.stockStatus` est une chaîne sans enum/check SQL ni gestion de quantité. Risque BCK-002.
- Les dates calendrier acceptent ISO avec offset, puis conservent des DateTime PostgreSQL UTC; aucune règle métier explicite de fuseau local n'est documentée.
- Les migrations peuvent être compatibles ou destructives mais l'impact live n'a pas été calculé.
- Aucun endpoint d'import/export/upload n'a été observé côté backend.

## Points sans preuve

- Aucune exécution des scripts `test:*integration`.
- Aucun test de cross-account live (User A vs User B).
- Aucun test de concurrence réelle ou de timeout/retry.
- Aucun dump/restauration PostgreSQL exécuté.
- Aucun test des limites de body avec un reverse proxy réel.

## Couverture et limites

P02 couvre les 18 fichiers Route Handler actifs, le schéma Prisma, les migrations principales et les validateurs courants. Les composants UI qui utilisent ces routes ne sont pas tous vérifiés ici. Les conclusions ne constituent pas une preuve sécurité: P03 devra auditer CSRF, cookies, secrets et confidentialité.

## Questions humaines requises

1. Le panier doit-il avoir une vraie quantité/stock ou seulement une preuve UI?
2. Le checkout doit-il être ajouté avant la RC ou exclu du périmètre?
3. L'inscription publique doit-elle rester désactivée?
4. Quelle règle d'arrondi monétaire est normative: 2 décimales, ROUND_HALF_UP ou autre?
5. Les mutations doivent-elles être idempotentes et avec quelle clé?

## Addendum décisionnel — 2026-11-19

Les questions ci-dessus décrivent l'état du relevé P02. Les décisions actuelles sont consignées dans ADR-008, ADR-009 et ADR-012:

- **BCK-001 / LIB-DATA-001:** les valeurs monétaires saisies doivent avoir au plus deux décimales; les fractions de centime sont rejetées. Les totaux de ligne restent `ROUND_HALF_UP`. `validation.js` et `invoice-migration.test.mjs` ont été mis à jour; le test ciblé passe. Statut `FIXED_PENDING_VERIFICATION`, car l'intégration PostgreSQL n'a pas été exécutée.
- **BCK-002 / LIB-DATA-002:** le panier est une revue sans commande, paiement ni réservation. Le statut de stock ne garantit pas la disponibilité finale; le risque transactionnel est accepté dans ce périmètre et doit être réévalué avant la vente réelle.
- **BCK-003 / LIB-DATA-003:** pas de couche générique d'idempotence en V1. Aucun retry automatique après résultat ambigu; les doubles soumissions UI et la réconciliation doivent être vérifiées. Les POST distincts hors facture peuvent encore créer des doublons.
- **BCK-004 / LIB-DATA-004:** l'inscription publique et l'auto-récupération sont exclues; les comptes sont provisionnés par opérateur. L'écart au contrat Gull historique est accepté par ADR-008.

Les preuves PostgreSQL et les tests de doubles soumissions restent des gates; aucune décision ci-dessus ne vaut preuve d'intégration live.

### Suivi P09 — 2026-11-19

La base PostgreSQL dédiée P09 a appliqué/restauré les neuf migrations; les six suites d'intégration disponibles passent, dont `test:invoice-integration`. Cette preuve locale met à jour le statut de `LIB-DATA-001`, mais ne remplace pas la CI. Aucun test Task/Cart dédié n'existe; voir `LIB-QUAL-005`.

## Conclusion
`PARTIAL`
