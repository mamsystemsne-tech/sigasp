# Cahier Des Charges

## Vision

SIGASP doit devenir un ERP SaaS multi-tenant enterprise, simple a deployer, lisible techniquement, securise et exploitable pour la gestion :

- du catalogue produit
- du stock
- des fournisseurs
- des achats
- des paiements
- des finances
- des bailleurs
- des utilisateurs
- des audits


La version de travail courante est multi-tenant avec isolation par organisation et `tenant_id`. La cible production exige une double barriere d'isolation: controles backend et PostgreSQL Row Level Security.

## Version de travail actuelle

Le perimetre actuellement implemente dans le code couvre :

- authentification JWT
- RBAC avec roles historiques `ADMIN`, `MANAGER`, `AGENT` et roles enterprise `SUPER_ADMIN`, `ORG_ADMIN`, `PROCUREMENT`, `FINANCE`, `PHARMACY`, `WAREHOUSE`, `AUDITOR`, `VIEWER`
- refresh tokens haches, rotation au refresh, detection de reuse et cookies `httpOnly`
- audit logs applicatifs avec trajectoire append-only
- CRUD produits
- CRUD fournisseurs
- mouvements de stock avec calcul dynamique
- commandes d'achat avec lignes
- reception partielle ou complete des commandes
- enregistrement des paiements
- synchronisation offline-first par file locale et endpoint batch
- dashboard analytique de base

## Objectifs produit

- fournir une base backend propre, modulaire et testable
- fournir un frontend React coherent pour l'administration
- connecter PostgreSQL de facon fiable
- supporter un mode offline partiel cote client
- garder une architecture simple a faire evoluer
- documenter les choix structurants dans le repo

## Exigences techniques

- backend Node.js + Fastify
- PostgreSQL
- Knex pour migrations et seeds
- validation Zod
- JWT pour l'authentification
- bcryptjs pour les mots de passe
- frontend React + Vite + Tailwind
- tests unitaires backend
- PostgreSQL Row Level Security sur les tables metier en production
- SQLite uniquement pour tests, developpement local ou stockage offline embarque

## Exigences fonctionnelles

### Auth

- inscription
- connexion
- profil courant
- lecture et mise a jour des utilisateurs selon permissions

### Produits

- creer, lire, modifier, supprimer un produit
- exposer le stock courant calcule dynamiquement
- couvrir le modele catalogue MSI: code produit, categorie, type, descriptions courte/longue, unite de mesure, famille WHO, CLIC, categorie qualite, dosage, forme pharmaceutique, barcode/GTIN
- associer un fabricant homologue avec pays, statut WHO prequalifie et certifications structurees
- associer des capacites de service normalisees par produit: injectable, implant, DIU, labo, consultation et extensions futures
- associer des canaux de distribution normalises par produit: centres, EM, FS, ASC, MSLADIES et extensions futures
- supporter la tracabilite pharmaceutique: lots, peremption, chaine froide, controle narcotique, stock minimum et stock maximum
- conserver la compatibilite API historique du module produits pendant l'enrichissement MSI

### Stock

- enregistrer des entrees
- enregistrer des sorties
- bloquer une sortie si le stock est insuffisant
- fournir un resume de stock par produit

### Fournisseurs

- creer, lire, modifier, supprimer un fournisseur

### Achats

- creer une commande d'achat
- associer des lignes produit
- modifier une commande non finalisee
- receptionner partiellement ou totalement une commande

### Paiements

- enregistrer un paiement lie a une commande
- empecher le depassement du montant de la commande

### Offline sync

- maintenir une file locale `sync_queue`
- exposer `POST /api/sync`
- appliquer les changements avec idempotence simple
- resoudre les conflits selon une regle initiale `last-write-wins`

### Multi-tenant et securite

- toutes les tables metier doivent porter un `tenant_id` non nul lorsque la base centrale est PostgreSQL
- le backend derive `tenant_id` et `organization_id` depuis l'acteur authentifie, jamais depuis un payload client standard
- les requetes critiques doivent s'executer sous contexte tenant transactionnel
- PostgreSQL doit activer RLS et `FORCE ROW LEVEL SECURITY` sur les tables metier
- les actions sensibles doivent alimenter `audit_logs`
- les routes doivent evoluer vers des schemas Fastify stricts avec rejet des champs inattendus
- les modules API critiques doivent definir au minimum `params`, `querystring` ou `body` selon la route

## Contraintes

- rester en monolithe modulaire
- eviter les microservices
- privilegier des changements incrementaux
- garder la documentation synchronisee avec le code
- conserver le multi-tenant comme exigence centrale de la V1 SaaS
- ne pas utiliser SQLite comme base SaaS principale

## Hors perimetre actuel

- microservices
- workflows comptables complexes
- synchronisation offline avec resolution de conflit avancee
- couverture E2E complete

## Criteres d'acceptation courants

- backend compile et demarre
- frontend compile
- tests unitaires backend passent
- migrations et seeds sont presents
- les modules principaux disposent d'API REST
- la documentation de setup et d'architecture est a jour
- les tests backend critiques passent
- les migrations securite sont additives et compatibles avec les donnees existantes

## Criteres a valider encore

- demarrage complet avec PostgreSQL local ou Docker
- validation RLS PostgreSQL reelle avec role applicatif non-owner
- execution de bout en bout du flux :
  `login -> CRUD produit/fournisseur -> commande -> reception -> paiement -> finance -> bailleur -> dashboard`
- schemas Fastify stricts sur toutes les routes API
- response schemas sur les routes de lecture et d'ecriture principales
- durcissement complet refresh token anti-reuse/device sessions
- retrait planifie de la compatibilite temporaire du refresh token dans le body JSON
- sync offline industrielle avec device registry, checksum et resolution de conflit par module
