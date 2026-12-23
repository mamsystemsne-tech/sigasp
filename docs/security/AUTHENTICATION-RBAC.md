# Authentification et RBAC

## Disponibilité

Le module NestJS fournit un login par mot de passe scrypt, des access tokens JWT
HS256 de courte durée, des refresh tokens opaques rotatifs, la révocation de
session et des contrôles RBAC tenant-scoped. Les modules Auth, Stock, Lots,
Transferts, Workflow, Procurement et Finance sont enregistrés sous `/api/v1`; les
routes sont fermées par défaut sauf celles marquées publiques.

| Méthode | Route | Accès |
|---|---|---|
| `POST` | `/auth/login` | Public |
| `POST` | `/auth/refresh` | Public, refresh token valide requis |
| `POST` | `/auth/logout` | Public, refresh token à révoquer |
| `GET` | `/auth/me` | Access token valide, permission `auth:read` |
| `POST` | `/auth/users` | `users:create` |
| `POST` | `/auth/mfa/enrollment` | Access token valide et mot de passe courant |
| `POST` | `/auth/mfa/enable` | Access token valide et code TOTP de confirmation |
| `POST` | `/auth/mfa/disable` | Access token valide, mot de passe courant et TOTP ou code de secours |
| `GET` | `/auth/mfa/policy` | `auth:mfa:manage` (`ORG_ADMIN`) |
| `PUT` | `/auth/mfa/policy` | `auth:mfa:manage` (`ORG_ADMIN`) |
| `POST` | `/auth/users/password-recovery` | `users:recover` (`ORG_ADMIN`) et mot de passe courant |
| `POST` | `/auth/password-recovery/complete` | Public, token de récupération valide |
| `POST` | `/auth/users/:userId/mfa/recovery-requests` | `users:mfa:recover` (`ORG_ADMIN`), mot de passe courant, step-up MFA et dossier opérateur |
| `GET` | `/auth/mfa/recovery-requests` | `users:mfa:recover` (`ORG_ADMIN`), demandes en attente hors demandes propres |
| `POST` | `/auth/mfa/recovery-requests/:requestId/approve` | `users:mfa:recover` (`ORG_ADMIN`) distinct, mot de passe, step-up MFA et référence concordante |
| `POST` | `/auth/api-keys` | `api-keys:manage` (`ORG_ADMIN`), mot de passe courant et step-up MFA |
| `GET` | `/auth/api-keys` | `api-keys:manage` (`ORG_ADMIN`), liste paginée sans secret |
| `GET` | `/auth/api-keys/:keyId` | `api-keys:manage` (`ORG_ADMIN`), détails sans secret |
| `POST` | `/auth/api-keys/:keyId/revoke` | `api-keys:manage` (`ORG_ADMIN`), mot de passe courant et step-up MFA |
| `POST` | `/stock/warehouses` | `stock:create` |
| `GET` | `/stock/warehouses` | `stock:read` |
| `POST` | `/stock/locations` | `stock:create` |
| `GET` | `/stock/locations` | `stock:read` |
| `POST` | `/stock/products` | `stock:create` |
| `GET` | `/stock/products` | `stock:read` |
| `POST` | `/stock/movements` | `stock:create` |
| `GET` | `/stock/movements` | `stock:read` |
| `GET` | `/stock/products/:productId/balance` | `stock:read` |
| `POST` | `/lots` | `lots:create` |
| `GET` | `/lots` | `lots:read` |
| `GET` | `/lots/:lotId/balance` | `lots:read` |
| `POST` | `/lots/:lotId/recall` | `lots:recall` |
| `POST` | `/transfers` | `transfers:create` |
| `GET` | `/transfers` | `transfers:read` |
| `GET` | `/transfers/:id` | `transfers:read` |
| `POST` | `/transfers/:id/execute` | `transfers:execute` |
| `POST` | `/transfers/:id/cancel` | `transfers:cancel` |
| `POST` | `/workflows/definitions` | `workflow:create` |
| `GET` | `/workflows/definitions` | `workflow:read` |
| `POST` | `/workflows/instances` | `workflow:create` |
| `GET` | `/workflows/instances/:id` | `workflow:read` |
| `POST` | `/workflows/instances/:id/transitions` | `workflow:transition` et permission de l'arête |
| `POST` | `/procurement/suppliers` | `procurement:suppliers:create` |
| `GET` | `/procurement/suppliers` | `procurement:read` |
| `POST` | `/procurement/requests` | `procurement:requests:create` |
| `GET` | `/procurement/requests` | `procurement:read` |
| `GET` | `/procurement/requests/:id` | `procurement:read` |
| `POST` | `/procurement/requests/:id/quotes` | `procurement:quotes:create` |
| `GET` | `/procurement/requests/:id/quote-comparison` | `procurement:read` |
| `POST` | `/procurement/requests/:id/award` | `procurement:award` |
| `GET` | `/procurement/orders` | `procurement:orders:read` |
| `GET` | `/procurement/orders/:id` | `procurement:orders:read` |
| `POST` | `/procurement/orders/:id/receipts` | `procurement:receipts:create` |
| `GET` | `/procurement/receipts` | `procurement:receipts:read` |
| `POST` | `/procurement/invoices` | `procurement:invoices:create` |
| `GET` | `/procurement/invoices` | `procurement:invoices:read` |
| `GET` | `/procurement/invoices/:id` | `procurement:invoices:read` |
| `POST` | `/procurement/invoices/:id/accept-exception` | `procurement:invoices:exceptions:accept` |
| `POST` | `/offline/devices` | `offline:devices:manage` (`ORG_ADMIN`) |
| `GET` | `/offline/devices` | `offline:sync` |
| `POST` | `/offline/devices/:id/revoke` | `offline:devices:manage` (`ORG_ADMIN`) |
| `POST` | `/offline/sync` | `offline:sync` et permission du domaine de chaque commande |
| `GET` | `/offline/outbox` | `offline:sync` |
| `POST` | `/offline/outbox/ack` | `offline:sync` |
| `POST` | `/finance/accounts` | `finance:accounts:create` |
| `GET` | `/finance/accounts` | `finance:accounts:read` |
| `POST` | `/finance/budgets` | `finance:budgets:create` |
| `GET` | `/finance/budgets` | `finance:budgets:read` |
| `POST` | `/finance/journals` | `finance:journals:create` |
| `GET` | `/finance/journals` | `finance:journals:read` |
| `GET` | `/finance/journals/:id` | `finance:journals:read` |
| `POST` | `/finance/payments` | `finance:payments:create` |
| `GET` | `/finance/payments` | `finance:payments:read` |
| `GET` | `/finance/payments/:id` | `finance:payments:read` |
| `POST` | `/finance/payments/:id/reverse` | `finance:payments:reverse` |

Le document OpenAPI décrit les 19 opérations Auth avec leurs corps, réponses,
paramètres UUID, limites et erreurs HTTP, et distingue explicitement les
routes publiques des routes protégées par Bearer. Les clés API, jetons de
récupération, secret TOTP et codes de secours sont documentés sans exemples de
valeurs; les secrets de clés ne sont retournés qu'à leur création.

Le login reçoit `{ tenantCode, email, password, mfaCode? }`; le second facteur
est requis après validation du mot de passe si le compte a activé le MFA. Le
refresh et le logout
reçoivent `{ refreshToken }`. La création d'utilisateur reçoit
`{ email, displayName, password, role }`; les rôles attribuables sont
`ORG_ADMIN`, `STOCK_MANAGER`, `STOCK_VIEWER`, `WORKFLOW_MANAGER`,
`PROCUREMENT_MANAGER`, `FINANCE_MANAGER` et `FINANCE_VIEWER`. Toutes les écritures Auth multi-table sont réalisées
dans une transaction tenant-scoped et auditées.
La lecture du solde Stock renvoie `{ productId, locationId, balance }`;
`locationId` vaut `null` pour le solde global.

Si un compte a activé le MFA, le login sans `mfaCode` renvoie HTTP 401 avec
`MFA_REQUIRED`; un code invalide ou déjà consommé renvoie `INVALID_MFA_CODE`.
Les réponses d'erreur d'enrôlement/désactivation peuvent aussi renvoyer
`MFA_ALREADY_ENABLED`, `MFA_ENROLLMENT_EXPIRED` ou `MFA_NOT_ENABLED` (HTTP 409).
Les erreurs d'identifiants restent génériques. La politique tenant est
configurée par `{ requiredRoles: [...] }`; seul `ORG_ADMIN` peut lire ou
modifier la liste des rôles concernés.

Quand un rôle est soumis à MFA mais que l'utilisateur n'a pas encore activé
son facteur, le login retourne `mfaEnrollmentRequired: true` et une session
limitée à 30 minutes. Cette session ne peut accéder qu'aux routes d'enrôlement
et d'activation; les autres routes protégées répondent `MFA_ENROLLMENT_REQUIRED`
(HTTP 403). La validation TOTP d'activation lève cette restriction. Une
politique absente ou une liste de rôles vide conserve le comportement optionnel.

La récupération de compte est initiée par un `ORG_ADMIN` après revalidation de
son propre mot de passe. Le corps `{ email, currentPassword }` renvoie une seule
fois `{ recoveryToken, expiresAt }`; l'administrateur doit vérifier l'identité
de l'utilisateur et remettre le token par un canal hors bande approuvé. Le
token aléatoire n'est conservé qu'en hash, expire après 15 minutes et ne peut
être consommé qu'une fois. L'endpoint public reçoit
`{ tenantCode, email, recoveryToken, password }`, est limité à cinq tentatives
par IP et par fenêtre de 15 minutes, change le mot de passe et révoque les
sessions. Cette opération ne désactive ni ne contourne le MFA; un facteur perdu
doit être remplacé avec un code de secours ou une procédure opérateur dédiée.
L'envoi automatique d'e-mail n'est pas configuré.

Le reset opérateur MFA est un parcours à double contrôle. La demande reçoit
`{ currentPassword, mfaCode, caseReference }`; elle exige un step-up MFA valide
à usage unique, vise un autre utilisateur actif du même tenant avec facteur
activé et rôle soumis à la politique MFA, puis expire après 30 minutes. Le
reset n'a pas lieu à cette étape. Un second administrateur MFA distinct liste
les demandes actives et les approuve avec
`{ currentPassword, mfaCode, caseReference }`; la référence doit correspondre
et l'auto-approbation est refusée. L'approbation revalide l'éligibilité de la
cible puis supprime facteur/codes, révoque sessions et clés API et audite
demandeur, approbateur et référence dans la même transaction. La cible doit
ensuite se ré-enrôler dans une session restreinte. Les rôles hors politique sont
refusés. La vérification d'identité hors bande demeure une procédure
opérationnelle non prouvée par la référence de dossier.

## Clés API

La création reçoit `{ name, permissions, expiresInDays?, currentPassword,
mfaCode }`; la durée vaut 30 jours par défaut et doit rester entre 1 et 90 jours.
Le `mfaCode` est un TOTP valide ou un code de secours non consommé. La réponse
`201` contient `{ id, name, permissions, expiresAt, apiKey }`. Le champ
`apiKey` est le seul retour du secret, sous la forme
`sgasp_<tenantUUID>.<keyUUID>.<secret>`; il ne peut pas être récupéré ensuite.
Les permissions sont limitées à 20 permissions actuelles du propriétaire.
Les scopes `auth:*`, `users:*`, `api-keys:*` et `offline:devices:manage` sont
refusés. Les listes sont paginées (`page`, `limit`, maximum 100) et n'exposent
ni token ni hash. La révocation reçoit `{ currentPassword, mfaCode }`.

Pour chaque appel bearer, l'application vérifie le tenant incorporé, le hash
du token, l'expiration, la révocation, l'activité du propriétaire et ses droits
à jour. Les permissions effectives sont l'intersection des scopes enregistrés
et des permissions RBAC courantes; les clés n'héritent pas des permissions
administratives de leur propriétaire. Si sa politique impose le MFA et que le
propriétaire ne s'est pas enrôlé, l'authentification machine est refusée.
`last_used_at` est actualisé au plus une fois toutes les cinq minutes.
La récupération de mot de passe, la désactivation et le reset opérateur MFA
révoquent aussi les clés du propriétaire. La création et la révocation sont
auditées sans inclure le secret. Voir
[ADR-0009](../architecture/ADR-0009-scoped-api-keys.md).

## Permissions initiales

| Rôle | Permissions |
|---|---|
| `ORG_ADMIN` | Toutes les permissions initiales, dont `users:recover`, `users:mfa:recover`, `auth:mfa:manage`, `api-keys:manage` |
| `STOCK_MANAGER` | `auth:read`, `stock:read`, `stock:create`, `offline:sync`, permissions Transferts, `lots:read`, `lots:create`, `lots:recall` et `workflow:read`, `workflow:transition`, `workflow:approve` |
| `STOCK_VIEWER` | `auth:read`, `stock:read`, `transfers:read`, `lots:read` |
| `WORKFLOW_MANAGER` | `workflow:read`, `workflow:create`, `workflow:transition`, `workflow:approve` |
| `PROCUREMENT_MANAGER` | Permissions Procurement, `offline:sync`; `workflow:read`, `workflow:transition`, `workflow:approve` |
| `FINANCE_MANAGER` | Lecture/écriture des comptes, budgets, journaux et paiements Finance, `offline:sync` |
| `FINANCE_VIEWER` | Lecture seule des comptes, budgets, journaux et paiements Finance |

`users:read` est défini au catalogue, mais aucune route de lecture des
utilisateurs n'est encore publiée. Seul `ORG_ADMIN` peut créer des utilisateurs
avec les rôles disponibles.

## Sessions et tokens

- Les mots de passe sont stockés sous forme de hash scrypt avec sel aléatoire.
- Les access tokens signés contiennent `iss`, `aud`, `sub`, `tid`, `sid`,
  `jti`, `iat` et `exp`. La session et l'état actif de l'utilisateur sont
  revérifiés en base à chaque requête authentifiée.
- Les access tokens expirent par défaut après 15 minutes; la durée configurée
  (`JWT_ACCESS_TTL`) est plafonnée à une heure.
- Le refresh token est présenté sous la forme
  `tenantUUID.sessionUUID.secret`; seule l'empreinte SHA-256 du secret est
  stockée. Une rotation invalide l'ancien token. Le rejeu d'un token révoqué
  révoque la session entière.
- La durée de session/refresh est contrôlée par `AUTH_REFRESH_TTL_DAYS`
  (1–90 jours, valeur par défaut 14).
- Le login est limité par défaut à 60 tentatives/IP et 12 tentatives par
  combinaison tenant/email sur 15 minutes. L'identité de compte est normalisée
  puis hashée pour la clé du limiteur; elle n'est pas ajoutée aux logs ni
  conservée en clair dans la clé. Chaque tentative, y compris un login réussi,
  consomme une unité. Cette limite peut temporairement bloquer un compte ciblé
  par des tiers; elle n'inactive pas le compte et doit être surveillée avec les
  alertes anti-abus.
- `AUTH_LOGIN_WINDOW_MS`, `AUTH_LOGIN_IP_LIMIT` et
  `AUTH_LOGIN_ACCOUNT_LIMIT` permettent d'ajuster ces valeurs. Les compteurs
  globaux et Auth sont stockés dans PostgreSQL, partagés entre les réplicas;
  seule une empreinte SHA-256 de la clé Nest est persistée. Chaque limite
  produit une écriture DB, donc le débit et la latence doivent être surveillés;
  un magasin dédié pourra être adopté si la charge l'exige. L'IP vient de la
  connexion Express :
  derrière un proxy, configurer uniquement les proxys de confiance au niveau
  du serveur et ne jamais faire confiance aveuglément à `X-Forwarded-For`.
- Le MFA TOTP utilise des codes à six chiffres (pas de 30 secondes, tolérance
  d'un pas), une clé AES-256-GCM dédiée (`MFA_ENCRYPTION_KEY`) et dix codes de
  secours aléatoires dont seuls les hash SHA-256 sont conservés. Une période
  TOTP ne peut être consommée qu'une fois; les codes de secours sont à usage
  unique. L'enrôlement expire après cinq minutes et exige le mot de passe
  courant; les codes de secours sont affichés une seule fois à l'activation.
  La désactivation exige le mot de passe et un facteur valide, écrit l'audit
  et révoque toutes les sessions et clés API. Garder la même clé dédiée sur toutes les
  réplicas et la sauvegarder dans le gestionnaire de secrets; sa rotation
  nécessite un ré-enrôlement contrôlé.
- La politique MFA par tenant stocke les rôles obligatoires dans
  `auth_mfa_policies`; elle est modifiable par `ORG_ADMIN`, auditée et protégée
  par RLS forcée. `202611160001_auth_mfa_policy.js` ajoute aussi la permission
  `auth:mfa:manage` (décision détaillée dans [ADR-0006](../architecture/ADR-0006-tenant-mfa-enforcement.md)).
  Une politique plus stricte s'applique à chaque authentification, y compris
  aux sessions déjà émises.
- La récupération de mot de passe, protégée par `users:recover`, utilise
  `auth_password_recovery_tokens` tenant-scoped et RLS forcée. L'émission
  demande un mot de passe administrateur courant; la consommation met à jour
  le mot de passe, révoque les sessions et écrit l'audit dans la même
  transaction. Les clés API actives du compte sont également révoquées. Voir
  [ADR-0007](../architecture/ADR-0007-admin-mediated-password-recovery.md).
- Le reset du facteur perdu, protégé par `users:mfa:recover`, exige deux
  administrateurs distincts avec mot de passe et step-up MFA, une référence de
  dossier et un compte cible soumis à la politique MFA. Il interdit
  l'auto-approbation, supprime facteur/codes, révoque sessions et clés API,
  audite demandeur et approbateur, puis force le ré-enrôlement. La vérification
  d'identité reste une procédure opérateur hors bande; voir
  [ADR-0008](../architecture/ADR-0008-operator-mfa-factor-recovery.md).
- Les clés API, protégées par `api-keys:manage`, ne conservent que le hash
  SHA-256 d'un bearer secret révélé une seule fois. La création/révocation
  exigent mot de passe et step-up MFA; les scopes sont bornés et intersectés
  avec le RBAC actuel du propriétaire à chaque requête. Expiration, révocation,
  RLS, audit et invalidation après récupération Auth sont appliqués par
  `202611160004_api_keys.js`; voir
  [ADR-0009](../architecture/ADR-0009-scoped-api-keys.md).
- La migration `202611130002_auth_rbac.js` active et force RLS pour les
  affectations de rôles, sessions et refresh tokens. Les catalogues
  `roles`, `permissions` et `role_permissions` sont globaux.
  `202611140002_stock_transfers.js` ajoute les permissions de transfert aux
  rôles `ORG_ADMIN`, `STOCK_MANAGER` et `STOCK_VIEWER` (lecture seule pour ce
  dernier).
  `202611140003_workflow_core.js` ajoute les permissions Workflow et le rôle
  `WORKFLOW_MANAGER`.
  `202611140004_procurement_core.js` ajoute les permissions Procurement et le
  rôle `PROCUREMENT_MANAGER`.
  `202611140005_lot_traceability.js` ajoute les permissions Lots; `STOCK_MANAGER`
  peut créer/rappeler et `STOCK_VIEWER` dispose de la lecture seule.
  `202611140006_finance_ledger.js` ajoute les permissions Finance et les rôles
  `FINANCE_MANAGER` / `FINANCE_VIEWER`; `ORG_ADMIN` conserve les permissions
  Finance complètes. `202611140007_procurement_matching.js` ajoute les
  permissions commande/réception/facture au rôle `PROCUREMENT_MANAGER` et à
  `ORG_ADMIN`. `202611140008_offline_sync.js` ajoute `offline:sync` aux
  gestionnaires Stock/Procurement/Finance et `offline:devices:manage` à
  `ORG_ADMIN`; le service vérifie aussi la permission métier requise par
  chaque commande hors ligne.

## Premier administrateur

Après migration et création du tenant, définir temporairement
`BOOTSTRAP_ADMIN_TENANT_CODE`, `BOOTSTRAP_ADMIN_EMAIL`,
`BOOTSTRAP_ADMIN_NAME` et `BOOTSTRAP_ADMIN_PASSWORD`, puis exécuter
`npm run auth:bootstrap`. La commande utilise la connexion migrator, n'accepte
que les tenants actifs sans utilisateur et refuse tout second bootstrap.
Retirer les variables sensibles de l'environnement après l'opération. Ne pas
mettre un mot de passe réel dans Git, un seed, une image ou les journaux.

Le processus local nécessite un `JWT_ACCESS_SECRET` d'au moins 32 octets.
En production, générer `MFA_ENCRYPTION_KEY` avec une source aléatoire
cryptographique (32 octets encodés en base64url), l'injecter via le gestionnaire
de secrets et ne jamais la partager avec les secrets runtime/migration/JWT.
Les secrets runtime/migration/JWT/MFA doivent être distincts, injectés
depuis un gestionnaire de secrets; aucune valeur contenant `CHANGE_ME` (sans
distinction de casse), aucun secret de moins de 32 octets et aucun partage de
secret ne sont acceptés par la configuration production. Le secret migrator est
exigé et contrôlé lorsque la configuration Knex de migration est construite.

## Limites actuelles

Le MFA TOTP peut être imposé par rôle au niveau du tenant; la récupération est
administrée manuellement et ne fournit pas d'envoi automatique ni de
récupération d'un second facteur perdu. La gestion complète des rôles n'est
pas encore livrée. Les tests Auth/RBAC, Stock, transferts,
Workflow, Procurement, Lots, Finance et Offline ainsi que leurs migrations
ont été validés sur PostgreSQL de test; les migrations Auth sont aussi
appliquées au volume local. Un administrateur de développement est déjà actif
dans le tenant local `SIGASP-DEV`. Cette mention correspond à un état local
antérieur. Le projet `sigasp-mvp-local` initialise ce tenant par le seed de
développement idempotent, puis dispose d'un administrateur local créé le
27 novembre 2026 via le bootstrap documenté. L'identifiant local est
`admin@sigasp.local`; son mot de passe aléatoire reste dans
`.env.mvp.local` sous `LOCAL_ADMIN_PASSWORD` et ne doit pas être repris en
production. Chaque nouvel environnement doit effectuer son propre bootstrap
avec une identité et des secrets propres.


## Addendum 23 December 2026 - Workflow assignment candidates
Implemented tenant-scoped GET /workflows/instances/:id/assignment-candidates and replaced manual UUID entry in the Web assignment/delegation form with a candidate select. Candidates are active users with at least one permission for an outgoing transition from the instance state; separation-of-duties rules match the assignment service. Response is capped at 200 and exposes only id/displayName. Assignment/delegation POST rechecks eligibility. PostgreSQL integration assertion added; execution evidence is recorded after the focused checks complete.
