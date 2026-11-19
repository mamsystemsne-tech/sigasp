# Contenu du dossier complet V2

- Socle monorepo npm + API NestJS JavaScript.
- Knex provider, transaction service, migrations foundation/Stock/Auth-RBAC/Workflow/Procurement/Lots/Finance, commandes/réceptions/factures Procurement, seed dev et scripts.
- 8 modules métier déclarés et documentés.
- Dockerfile et Compose PostgreSQL/API.
- Images API et migration fondées sur une image Node 22 distroless épinglée, non-root et sans npm; image PostgreSQL épinglée, exécutée sous `postgres` avec racine read-only et `tmpfs`; SBOM BuildKit applicatives, migrations réellement testées contre PostgreSQL jetable, healthcheck HTTP API validé et gate Trivy CI configurée pour les CVE critiques/hautes corrigibles des trois images (scans locaux incomplets par erreur registre puis timeout, CI distante non exécutée).
- Authentification JWT/scrypt avec rotation et révocation des sessions; RBAC initial; bootstrap administrateur; routes Stock, Transferts, Workflow, Procurement, Lots et Finance protégées.
- Séparation runtime/migrator PostgreSQL renforcée par des ACL : runtime ne modifie pas les tenants/catalogues RBAC, n'accède pas à l'état des migrations et ne peut pas altérer/supprimer l'audit.
- Triggers PostgreSQL append-only sur `audit_logs` et tests d'interdiction `UPDATE`/`DELETE`/`TRUNCATE` y compris avec le rôle migrator.
- Limitation HTTP globale/Auth partagée entre réplicas via compteurs PostgreSQL atomiques, clés hashées, expiration et tests de concurrence/nettoyage.
- Test PostgreSQL de catalogue garantissant RLS forcée et policy `app.tenant_id` sur chaque table tenant-scoped.
- Finance: comptes, budgets plafonnés, journaux équilibrés et paiements annulables par contre-écriture, avec RLS, audit, idempotence et RBAC.
- Procurement: commandes créées sur attribution, réceptions partielles et rapprochement facture/commande/réception avec Workflow obligatoire pour les écarts.
- Offline: appareils, inbox/outbox idempotentes et séquencées, synchronisation allowlistée des commandes Stock/Procurement/Finance et droits du domaine revérifiés.
- Tests Vitest unitaires et intégration PostgreSQL conditionnelle pour Auth/RBAC, Stock, Transferts, Workflow, Procurement, Lots, Finance et Offline.
- Workflow : affectations nominatives, délégations versionnées par état, échéances explicites optionnelles et détection tenant-scoped des retards, avec audit append-only, RLS et contrôle du titulaire lors des transitions.
- ADR, architecture, sécurité, transactions, backlog, stratégie de tests et ERD des domaines portés.
- Procédure d'inventaire et de préparation de transition des rôles PostgreSQL pour volumes existants; aucune bascule de volume persistant n'est présumée effectuée.
- Inventaire source (modules, tables, migrations) et 51 migrations historiques archivées.
- Agents IA et prompts Copilot/Codex.
- Diagrammes de contexte et séquence.

Limite : les 49 modules historiques ne sont pas tous portés fonctionnellement. Le dictionnaire actuel décrit les tables cibles livrées, pas le domaine métier complet; celui-ci doit être validé par dump/analyse exhaustive. Les budgets Procurement, paiement Finance des factures, FX/clôture comptable, intégration Lots/chaîne du froid, triangulation, synchronisation Offline générique avec versions/tombstones métier, interface utilisateur et certification production restent à faire.
