# P03 — Audit sécurité applicative et supply chain

**Agent :** A3  
**Mode :** lecture seule ; tests uniquement sur environnement local/jetable autorisé.

Examine auth, sessions, RBAC, ownership, CSRF, CORS, XSS, injection, SSRF, redirections, rate limiting, headers, secrets, logs, uploads, exports, données personnelles, Prisma/SQL, déploiement et dépendances.

Pour chaque contrôle, précise :
- mécanisme présent ;
- configuration réellement active ;
- scénario de contournement ;
- impact et exploitabilité dans le contexte ;
- preuve fichier/ligne ou résultat de test ;
- sévérité P0–P3 et confiance ;
- correction recommandée et test de non-régression.

Vérifie spécialement la confiance du proxy IP : le header doit être fixé par un proxy de confiance et l'accès direct au backend doit être empêché. Un header contrôlé par le client ne compte pas.

Ne lance pas de scan externe, d'exploitation destructive ou de test sur production. Ne révèle aucun secret.

**Livrable :** `03-security.md` + threat model. Aucun changement de code.
