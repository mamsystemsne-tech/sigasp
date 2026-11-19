# Deployment Checklist

## 📋 Important

**Version avancee disponible:** Voir [DEPLOYMENT_CHECKLIST_ADVANCED.md](DEPLOYMENT_CHECKLIST_ADVANCED.md) pour la checklist complete de production (phases, infrastructure, securite, monitoring).

**Cette page:** Checklist rapide pour verification avant deploiement.

---

## Avant de deployer

- [ ] verifier que `.env` de production ne contient pas les valeurs par defaut
- [ ] definir `DATABASE_URL` vers la base PostgreSQL cible
- [ ] definir un `JWT_SECRET` robuste (>=64 caracteres)
- [ ] definir `FRONTEND_URL` avec l'URL reelle du poste d'administration
- [ ] verifier que les ports exposes sont coherents avec l'infrastructure cible
- [ ] verifier que `NODE_ENV=production` est bien defini
- [ ] verifier que `JWT_EXPIRES_IN` est coherent avec la politique de session cible
- [ ] `COOKIE_SECURE=true` configure en production
- [ ] Certificat SSL/TLS valide en place

## Verification backend

- [ ] lancer `npm run db:init` (migrations)
- [ ] lancer `npm test` (tous les tests passent)
- [ ] lancer `npm run quality:api` ou `node backend/scripts/verify-api.js`
- [ ] verifier `GET /health` retourne 200
- [ ] verifier `GET /status` retourne 200
- [ ] verifier que les logs d'erreur incluent `requestId`, `method`, `url` et `userId` quand disponible
- [ ] verifier qu'aucune route critique n'accepte un payload invalide (dates, references, montants)

## Verification frontend

- [ ] definir `VITE_API_URL` si l'API n'est pas servie depuis `http://localhost:3000/api`
- [ ] lancer `npm run frontend:build` ou `npm --prefix frontend run build`
- [ ] verifier la connexion avec un compte valide
- [ ] verifier les modules Produits, Fournisseurs, Achats et Paiements
- [ ] verifier la synchronisation offline en simulant une coupure reseau
- [ ] verifier la resolution des conflits offline via `garder local` et `garder serveur`

## Verification metier

- [ ] creer un produit
- [ ] creer un fournisseur
- [ ] creer une commande d'achat
- [ ] enregistrer un paiement
- [ ] verifier le tableau de bord
- [ ] verifier le comportement hors ligne puis la resynchronisation
- [ ] verifier qu'une creation de paiement refuse bien :
  - [ ] une reference invalide
  - [ ] une commande absente
  - [ ] un montant <= 0
  - [ ] une date hors format `AAAA-MM-JJ`

## Apres deploiement

- [ ] surveiller les logs backend au premier demarrage
- [ ] verifier que la base repond sans erreur de migration
- [ ] verifier qu'une expiration de token renvoie bien vers la page de connexion
- [ ] verifier le tableau de bord de synchronisation offline et traiter les conflits residuels
- [ ] Monitoring actif (logs, metrics, health checks)
- [ ] SLA monitoring en place (uptime, latency)

---

**Voir aussi:** [DEPLOYMENT_CHECKLIST_ADVANCED.md](DEPLOYMENT_CHECKLIST_ADVANCED.md), [GUIDE_TEST_MANUEL.md](GUIDE_TEST_MANUEL.md)
