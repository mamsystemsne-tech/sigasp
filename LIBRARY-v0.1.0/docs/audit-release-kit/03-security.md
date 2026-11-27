# Rapport — P03 / sécurité applicative

- Date UTC : 2026-11-18T20:41:59Z
- Agent : A3
- Commit SHA : indisponible — aucun commit Git
- Branche : master
- Périmètre : authentification, sessions, RBAC/ownership, CSRF/origine, proxy IP, cookies, headers, secrets, logs, Prisma/SQL
- Exclusions : scan externe, exploitation destructive, production, tests agressifs

## Résumé exécutif

Plusieurs protections sont observables: mot de passe scrypt, session aléatoire avec HMAC, cookie HttpOnly/SameSite, vérification d'origine sur les mutations, ownership côté serveur et SQL paramétré pour le limiter de connexion.

Les risques principaux restent liés au déploiement et à la configuration: quatre headers de base sont maintenant configurés et testés localement. ADR-010 fixe la cible reverse-proxy/TLS et la stratégie CSP/HSTS, mais aucune preuve de clôture réseau ni preuve HTTP/CSP externe n'est disponible.

Aucun secret n'a été affiché ni copié dans ce rapport.

## Méthode

| Contrôle | Résultat | Statut |
|---|---|---|
| Hash password | scrypt N=32768, r=8, p=1, sel 16 octets | PASS statique |
| Session | token 32 octets aléatoires, HMAC SHA-256, cookie HttpOnly/SameSite | PASS statique |
| Cookie production | `secure=true` lorsque NODE_ENV=production | PASS statique |
| Origin/mutation | origin vérifiée contre APP_URL sur routes observées | PARTIAL |
| Ownership | owner/sender/recipient appliqué côté serveur | PARTIAL |
| SQL | Prisma; `$queryRaw` avec interpolation Prisma paramétrée | PASS statique |
| Proxy IP | whitelist de deux headers, validation IP unique | PARTIAL |
| Security headers | nosniff, X-Frame-Options, Referrer-Policy et Permissions-Policy restrictive configurés; CSP/HSTS absents | PARTIAL |
| Secrets | `.env` ignoré, `.env.example` sans secret réel | PASS statique |
| Logs | aucun logging de mot de passe/secret observé dans les modules audités | PARTIAL |

## Threat model simplifié

### Acteurs
- Utilisateur anonyme.
- Utilisateur USER authentifié.
- Utilisateur ADMIN authentifié.
- Attaquant réseau externe.
- Administrateur d'infrastructure/déploiement.

### Actifs
- Hash mots de passe et secrets de session.
- Sessions PostgreSQL.
- Factures, contacts, tâches, messages, événements, produits/panier.
- Compte ADMIN.

### Limites de confiance
- Navigateur → Next.js.
- Next.js → PostgreSQL.
- Reverse proxy → Next.js pour adresse IP.
- Next.js → cookie de session.

### Abus principaux
- Rejeu/fixation de session.
- CSRF contre mutations.
- Escalade horizontale vers un objet d'un autre utilisateur.
- Escalade verticale vers un rôle ADMIN.
- Contournement du rate limit via IP proxyée.
- Injection XSS ou chargement de ressources non autorisées.
- Exposition de PII dans erreurs/responses.

## Mécanismes et évaluations

### Authentification

- `hashPassword` utilise scrypt, sel aléatoire 16 octets et vérification timing-safe.
- `verifyPassword` valide l'algorithme et les paramètres avant la dérivation.
- Les comptes désactivés sont refusés lors du login.
- Les tentatives sont journalisées par compte/IP dans PostgreSQL.
- `burnPasswordVerification` limite l'écart timing pour utilisateur inconnu.

**Limites:** aucune MFA/recovery session n'est cartographiée; PII login est normalisée en lower-case; aucune preuve live du rate limit distribué n'a été exécutée.

### Sessions

- Token aléatoire 32 octets, base64url.
- Token HMAC-SHA256 stocké dans PostgreSQL; token brut uniquement cookie.
- TTL 7 jours.
- Cookie HttpOnly, Secure en production, SameSite=Lax.
- Session expirée ou compte désactivé entraîne suppression.

**Risques non confirmés:** rotation lors du login non obligatoire mais chaque login crée une nouvelle session; aucune révocation globale de toutes les sessions lors d'une désactivation de compte autre que les sessions déjà vérifiées lors de leur usage.

### Autorisation

- Le protected layout exige une session.
- Les Route Handlers vérifient la session au lieu de faire confiance au navigateur.
- Les ressources owner-scoped utilisent ownerId/senderId/recipientId dans Prisma.
- Inbox read restreint recipient.
- Chat restreint peer actif et la paire sender/recipient.
- Dashboard V4 restreint l'annuaire à un actif ADMIN.

**Limite:** aucun contrôle de rôle ailleurs n'a été trouvé. Cela peut être correct si les rôles ne nécessitent pas de privilèges supplémentaires; à confirmer.

### CSRF / Origin

- Les routes POST/PATCH/DELETE observées vérifient `Origin` via `APP_URL`.
- Certaines routes no-store utilisent cache-control.
- Login exige origin mais n'autorise les requêtes avec un content-type autre que form-urlencoded.

**Limite:** `Origin` peut être absent pour certains navigateurs/clients; le comportement est fail closed. CORS n'est pas configuré, ce qui limite les appels cross-origin mais ne remplace pas une configuration explicite.

### Headers HTTP

- `poweredByHeader=false`.
- Au relevé P03 du 18 novembre, aucun CSP, HSTS, X-Content-Type-Options, frame-ancestors, Referrer-Policy ou Permissions-Policy n'était configuré; les quatre headers de base sont décrits dans le suivi SEC-002 ci-dessous.
- Dockerfile exécute Next standalone sur le port 3000; aucune configuration de reverse proxy de production n'est présente dans le dépôt.

### Proxy IP

- `.env.example` laisse `TRUSTED_CLIENT_IP_HEADER` vide.
- CI fixe `x-real-ip`, mais c'est un environnement jetable.
- Le code accepte uniquement `x-real-ip` ou `x-forwarded-for`.
- Il rejette les IPs invalides et les valeurs avec virgule.

**Blocker de confiance:** P03 ne peut pas démontrer qu'un proxy remplace/efface le header ni que l'accès direct au backend est interdit. Si la variable est active et le proxy ne filtre pas le header, l'adresse IP peut être contrôlée par le client.

### Injection / SQL

- Les requêtes utilisent Prisma.
- Le seul SQL brut observé utilise `$queryRaw` avec paramètres Prisma pour le rate limit.
- Aucun `dangerouslySetInnerHTML`, `eval` ou `innerHTML` n'a été trouvé dans les domaines inspectés.

### Secrets et logs

- `.gitignore` exclut `.env` et `.env.*`, sauf `.env.example`.
- Dockerfile contient seulement des valeurs de build placeholder.
- Aucun mot de passe brut ni cookie brut n'est journalisé dans les modules audités.

**Limite:** les logs Next/Prisma en production ne sont pas audités dans P03; PII peut apparaître en traces selon la configuration externe.

## Findings

### SEC-001 — Confiance proxy IP non démontrée

- Sévérité: P1
- Confiance: moyenne
- Fichier: `apps/web/lib/auth/rate-limit.js`
- Fichier config: `.env.example`
- Scénario: déploiement active `TRUSTED_CLIENT_IP_HEADER=x-forwarded-for`, mais accepte l'accès direct ou laisse le client fournir ce header.
- Impact: contournement du rate limit par rotation/adjonction d'une IP acceptée, selon la configuration proxy.
- Preuve: le code valide le format et refuse une valeur avec virgule, mais ne vérifie pas la topologie réseau ni n'impose une source proxy de confiance.
- Correction: ADR-010 décide d'un proxy TLS unique, d'une IP `X-Forwarded-For` normalisée et remplacée, et d'un backend inaccessible directement.
- Statut: P1 / la politique est décidée, mais la clôture réseau et le test direct/proxy restent non confirmés.

### SEC-002 — Headers de sécurité HTTP partiels

- Sévérité: P2
- Confiance: haute
- Fichier: `apps/web/next.config.mjs`
- Scénario: déploiement HTTPS sans CSP/HSTS contrôlés.
- Impact: exposition restante aux politiques CSP et transport non définies.
- Correction: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` et `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` sont configurés. ADR-010 retient CSP report-only avant enforcement et HSTS à l'edge après preuve HTTPS.
- Test: test ciblé des quatre headers passé; après rebuild, GET `/login` sur le serveur de production local a répondu 200 avec les quatre headers attendus. Aucun test externe HTTPS/CSP n'a été exécuté.
- Statut au 2026-11-19: partiel; finding non clos.

### SEC-003 — Aucun mécanisme de nettoyage global des sessions

- Sévérité: P3
- Confiance: moyenne
- Fichiers: `lib/auth/session.js`, `prisma/schema.prisma`
- Scénario: compte désactivé/récemment compromis; les sessions existantes restent en base jusqu'à l'expiration ou la prochaine requête.
- Impact: fenêtre de session jusqu'à 7 jours.
- Correction: documenter TTL, ajouter révocation globale lors désactivation/changement mot de passe, job de purge.
- Test: désactiver un compte puis appeler une page protégée et vérifier révocation immédiate.

### SEC-004 — Pas de cache/proxy policy globale explicitée

- Sévérité: P3
- Confiance: moyenne
- Fichiers: Route Handlers avec no-store observés; Next config sans headers globaux
- Scénario: reverse proxy ou CDN cache une page protégée malgré cookie.
- Impact: risque de persistance/copie de PII; Next peut rendre les pages dynamiques, mais aucune preuve proxy/CDN.
- Correction: définir `Cache-Control: private, no-store` pour les pages/API protégées, `Vary: Cookie` selon la plateforme.
- Test: capturer headers à 360/1440 avec session active/inactive derrière le proxy final.

### SEC-005 — Contrôle RBAC incomplet pour les opérations future

- Sévérité: P2
- Confiance: faible
- Fichiers: `lib/auth/authorization.js`, `lib/users/admin-users.js`
- Scénario: une future route ADMIN est ajoutée sans helper/rôle. Le modèle enum existe mais aucune politique centralisée de RBAC n'est visible.
- Impact: escalade ou données admin exposées par omissions.
- Correction: middleware/policy central ou garde réutilisable sur toute opération privilégiée.
- Test: matrice USER/ADMIN sur chaque route privilégiée.

## Menaces non confirmées

- CORS réel: aucun header configuré observé, à tester derrière le serveur final.
- CSP/XSS: aucun sink dangereux trouvé dans les modules inspectés, mais le build final peut intégrer des scripts externes.
- XSS via les données utilisateur: React échappe par défaut, aucune `dangerouslySetInnerHTML` trouvée.
- Open redirect: aucun paramètre utilisateur utilisé pour redirection fixe observé.
- SSRF: aucune URL externe fournie par utilisateur observée dans les Route Handlers.
- Upload: aucun endpoint upload API actif; composants UI upload peuvent être locaux.
- Export/import: aucun backend actif observé.

## Résultats de preuves

P03 n'a pas exécuté de requête HTTP ni démarré le serveur. Les mécanismes sont donc « présents dans le code » ou « statiquement plausibles », jamais « vérifiés en runtime ».

## Conclusion
`PARTIAL`
