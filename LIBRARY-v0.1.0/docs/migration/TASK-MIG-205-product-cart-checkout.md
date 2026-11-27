# MIG-205 - panier persistant et revue de commande

## Correspondance et source Gull

- `TEMPLATE/gull/html/src/product-cart.html` → `/cart` (`apps/web/app/(protected)/cart/page.js`).
- `TEMPLATE/gull/html/src/checkout.html` → `/checkout` (`apps/web/app/(protected)/checkout/page.js`).
- `TEMPLATE/gull/html/src/product-detail.html` fournit l’action « Ajouter au panier » sur `/product/[id]`.
- Les variantes de layout sont conservées comme références dans la matrice. Les montants, produits et coordonnées de démonstration Gull ne sont pas repris.

## Comportement livré

- `CartItem` persiste le propriétaire, le produit et une quantité de 1 à 99; une contrainte et une unicité SQL protègent la table, et les suppressions de compte/produit suppriment les lignes liées.
- Les lectures et mutations dérivent le propriétaire de la session serveur, vérifient que le produit appartient au même compte, valident les corps JSON avec Zod et contrôlent l’origine des mutations.
- Le panier permet d’ajouter, modifier et supprimer les produits existants. Le récapitulatif de commande lit ces mêmes lignes.
- Aucun prix, devise, total, adresse de livraison, commande payée ou formulaire de paiement n’est inventé. `/checkout` explique que le contrat commercial manque; le lot reste partiel.

## Contrôles et statut

- `npm run db:generate` : PASS avec Prisma Client 6.19.3.
- `npm run db:generate` : PASS avec Prisma Client 6.19.3. `npm run db:deploy` : PASS, migration `20261111180000_cart_items` appliquée.
- Diagnostic PostgreSQL : le conteneur LIBRARY était sain mais son port hôte n’était pas publié; `5432` était déjà utilisé par le conteneur `sigasp-v2-dev-fresh-db-1`. Pour préserver ce service, LIBRARY utilise `127.0.0.1:5433` par défaut. `.env` a été ajusté sur ce port sans afficher ni changer les identifiants; Compose a démarré le service LIBRARY sur 5433.
- Tests ciblés : PASS, 6/6; suite web : PASS, 232/232; ESLint : PASS; build production : PASS, 117 routes.
- Parcours Playwright authentifié Chromium 1.65.0 : assertions PASS, 1/1; ajout, quantité, checkout sans paiement, retrait et six largeurs sur les deux routes. Captures 360/1440 inspectées. Le runner Windows n’a pas quitté après `ok 1` et a été interrompu; code de sortie PARTIAL. Aucune fiche E2E résiduelle.
- Revue visuelle des rendus cibles effectuée aux largeurs mobile et desktop; comparaison pixel par pixel aux variantes source Gull encore en attente. Statut global `PARTIAL`.
- Revue visuelle Gull-vers-cible : en attente. Statut `PARTIAL`.

## Fichiers principaux

- `apps/web/prisma/schema.prisma`, `apps/web/prisma/migrations/20261111180000_cart_items/migration.sql`
- `apps/web/lib/products/cart-data.js`, `apps/web/lib/products/cart-validation.js`
- `apps/web/app/api/cart/route.js`, `apps/web/app/api/cart/items/[id]/route.js`
- `apps/web/components/products/AddProductToCartButton.jsx`, `ProductCartPanel.jsx`, `CheckoutReview.jsx`
- `apps/web/tests/e2e/product-cart.spec.js`
- `docs/migration/route-matrix.json`
