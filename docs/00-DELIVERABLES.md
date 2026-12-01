# Contenu du dossier complet V2

## Archive exécutable locale

La livraison Windows autonome est `release/sigasp-platform-2.0.0.zip`.
Son contrôle externe est `release/sigasp-platform-2.0.0.zip.sha256.txt`.
Empreinte finale vérifiée au 28 novembre 2026 :
voir `release/sigasp-platform-2.0.0.zip.sha256.txt`.

Après extraction, double-cliquer `START-MVP.bat` ou exécuter
`npm run mvp:start`. Le lanceur crée `.env.mvp.local` avec des secrets
aléatoires, construit les images PostgreSQL/API/migration/web, utilise un
projet Compose isolé, applique explicitement les migrations actives et
démarre les services. Il initialise `SIGASP-DEV` et bootstrappe au besoin
`admin@sigasp.local`; le mot de passe reste dans le fichier local ignoré par
Git et n'est ni imprimé ni inclus dans l'archive.

L’archive exclut `.env`, `.env.mvp.local`, `node_modules`, `.next`, coverage,
test-results, release, logs et fichiers ZIP internes. Elle contient
`START-MVP.bat`, `scripts/start-mvp.ps1`, Compose, dossier `docker/` et Dockerfiles, migrations,
API, web, docs et lockfile. Elle constitue une livraison locale vérifiée, pas
une image de production publiée ni une preuve de GO CI/production.

- Socle monorepo npm + API NestJS JavaScript.
- Knex provider, transaction service, migrations foundation/Stock/Auth-RBAC/Workflow/Procurement/Lots/Finance, commandes/réceptions/factures Procurement, seed dev et scripts.
- 8 modules métier déclarés et documentés.
- Images distroless non-root API, migration et web Next standalone; Compose PostgreSQL/API/web avec ports locaux alignés et migration explicite. Le volume PostgreSQL existant est conservé.
- Images API et migration fondées sur une image Node 22 distroless épinglée, non-root et sans npm; image PostgreSQL épinglée, exécutée sous `postgres` avec racine read-only et `tmpfs`; SBOM BuildKit applicatives, migrations réellement testées contre PostgreSQL jetable, healthcheck HTTP API validé et gate Trivy CI configurée pour les CVE critiques/hautes corrigibles des trois images. Scan complet du 19 novembre : API/migration passent; PostgreSQL échoue (1 Critical, 26 High sur `gosu`). Le candidat PostgreSQL 16.16 n'a pas pu être téléchargé/scanné (`unexpected EOF`, nouvelle tentative du 21 novembre tronquée à 13 409 648 / 111 464 354 octets) et sa source officielle utilise `gosu` compilé avec Go 1.24.6; un rescannage le 21 novembre a échoué au téléchargement de la base via les quatre sources Trivy officielles testées. Aucun digest n'a été changé. Le dépôt GitHub configuré est vide et la CI distante ne peut pas être vérifiée.
- Authentification JWT/scrypt avec rotation et révocation des sessions; RBAC initial; bootstrap administrateur; routes Stock, Transferts, Workflow, Procurement, Lots et Finance protégées.
- Séparation runtime/migrator PostgreSQL renforcée par des ACL : runtime ne modifie pas les tenants/catalogues RBAC, n'accède pas à l'état des migrations et ne peut pas altérer/supprimer l'audit.
- Triggers PostgreSQL append-only sur `audit_logs` et tests d'interdiction `UPDATE`/`DELETE`/`TRUNCATE` y compris avec le rôle migrator.
- Limitation HTTP globale/Auth partagée entre réplicas via compteurs PostgreSQL atomiques, clés hashées, expiration et tests de concurrence/nettoyage.
- Test PostgreSQL de catalogue garantissant RLS forcée et policy `app.tenant_id` sur chaque table tenant-scoped.
- Finance: comptes, budgets plafonnés, journaux équilibrés et paiements annulables par contre-écriture, avec RLS, audit, idempotence et RBAC.
- UI Web MVP (`apps/web`) : shell et cadre d'authentification Gull adaptés avec l'autorisation explicite du demandeur, client API Bearer SIGASP, consultation des commandes Procurement et création idempotente de réceptions. Sept tests Node, deux E2E mock et deux E2E contre NestJS/PostgreSQL jetables passent; le parcours réel vérifie aussi CORS local et refus RBAC pour un rôle sans permission Procurement. Aucun contrat, schéma ou accès Prisma n'est repris. Le CORS de production et l'accessibilité complète restent à valider.
- Scripts racine pour démarrer/construire les deux workspaces, tests web CI et migration sélective du CSS Gull; l'URL publique de l'API est injectée au build web. Le déploiement externe exige une configuration d'origine/CORS et un reverse proxy TLS.
- Procurement: commandes créées sur attribution, réceptions partielles et rapprochement facture/commande/réception avec Workflow obligatoire pour les écarts.
- Offline: appareils, inbox/outbox idempotentes et séquencées, synchronisation allowlistée des commandes Stock/Procurement/Finance et droits du domaine revérifiés.
- Tests Vitest unitaires et intégration PostgreSQL conditionnelle pour Auth/RBAC, Stock, Transferts, Workflow, Procurement, Lots, Finance et Offline.
- Workflow : affectations nominatives, délégations versionnées par état, échéances explicites optionnelles et détection tenant-scoped des retards, avec audit append-only, RLS et contrôle du titulaire lors des transitions.
- ADR, architecture, sécurité, transactions, backlog, stratégie de tests et ERD des domaines portés.
- Procédure d'inventaire et de préparation de transition des rôles PostgreSQL pour volumes existants; aucune bascule de volume persistant n'est présumée effectuée.
- Inventaire source (modules, tables, migrations) et 51 migrations historiques archivées.
- Agents IA et prompts Copilot/Codex.
- Diagrammes de contexte et séquence.

Limite : les 49 modules historiques ne sont pas tous portés fonctionnellement. Le dictionnaire actuel décrit les tables cibles livrées, pas le domaine métier complet; celui-ci doit être validé par dump/analyse exhaustive. Les budgets Procurement, paiement Finance des factures, FX/clôture comptable, intégration Lots/chaîne du froid, triangulation, synchronisation Offline générique avec versions/tombstones métier, couverture des autres domaines UI et certification production restent à faire. L'adaptation Gull ne revendique pas une parité pixel par pixel avec LIBRARY; le parcours navigateur/API réel est validé uniquement sur environnement local jetable, pas sur l'environnement de production. CORS de production, CSP/XSS et accessibilité complète restent hors validation.
