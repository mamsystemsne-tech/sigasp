# Roadmap

## Phase 1 - Fondations

- centraliser la documentation
- fixer le choix monolithe modulaire
- poser le backend Fastify
- brancher PostgreSQL

Statut :
termine

## Phase 2 - Noyau ERP

- ajouter auth JWT et RBAC
- implementer produits, stock, fournisseurs, achats et paiements
- structurer les modules en routes / services / repositories
- ajouter migrations, seeds et scripts de bootstrap

Statut :
termine cote code

## Phase 3 - Poste d'administration

- ajouter un frontend React/Vite
- poser les pages metier principales
- ajouter dashboard et composants de consultation
- connecter le frontend a l'API

Statut :
termine pour la structure et la consultation principale

## Phase 4 - Offline-first

- ajouter une base locale SQLite via `sql.js`
- ajouter `sync_queue`
- exposer `POST /api/sync`
- traiter les operations en batch avec idempotence simple

Statut :
version initiale en place

## Phase 5 - Stabilisation runtime

- verifier le demarrage complet avec PostgreSQL
- verifier les flux backend + frontend de bout en bout
- corriger les derniers ecarts de setup
- fiabiliser Docker Desktop / execution locale

Statut :
en cours

## Phase 6 - Durcissement

- ajouter des tests d'integration et E2E
- enrichir les formulaires CRUD frontend
- renforcer la gestion des conflits offline
- reduire les residus techniques et les fichiers herites
- homogeniser la gestion des erreurs frontend et des sessions expirees
- ajouter une checklist simple de deploiement

Statut :
en cours

Avancement recent :

- premiere suite d'integration API posee sur `auth`, `purchases` et `payments`
- couverture d'integration API etendue a `products`, `suppliers`, `stock` et `sync`
- gestion d'erreurs frontend uniformisee
- garde-fous de configuration production ajoutes
- synchro offline durcie avec retry visible et conflits `server-newer`
- actions utilisateur ajoutees sur la file offline pour rejouer ou abandonner les operations en echec/conflit
- resolution de conflit par entree ajoutee (`garder local` ou `garder serveur`) avec reprise forcee de version locale
- comparaison visuelle `local vs serveur` ajoutee dans le panneau de conflit offline
- ecrans frontend enrichis avec edition et suppression sur les modules REST principaux
- base de tests E2E frontend ajoutee (Playwright) sur login, navigation et flux metier principal
- scenarios E2E erreurs ajoutes (auth invalide, token expire, validations frontend)
- vues de detail ajoutees sur les mouvements de stock, commandes et paiements, avec reception de commande depuis l'interface
- navigation et actions frontend alignees sur le RBAC backend
