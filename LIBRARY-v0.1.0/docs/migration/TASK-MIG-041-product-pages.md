# MIG-041 — Écrans produits et commande

## Correspondance source → cible

| Source Gull HTML | Route protégée | Éléments repris |
| --- | --- | --- |
| `product-list.html` | `/products` | Filtres, résultats et pagination du catalogue |
| `product-detail.html` | `/product/[id]` | Visuels, caractéristiques, description et avis |
| `product-cart.html` | `/cart` | Articles, quantités et récapitulatif |
| `checkout.html` | `/checkout` | Panier, livraison, facturation et paiement |

Chaque route rend son écran distinct sous le layout protégé serveur de LIBRARY. La structure est adaptée au shell Gull large ; aucun runtime Gull/Angular/jQuery ni import depuis `TEMPLATE/` n’est utilisé.

## Contrats et sécurité

La cible n’a pas de modèle ni d’API produit, commande, livraison ou paiement. Les lignes, prix, totaux, comptes et moyens de paiement de démonstration sont exclus. Les écrans affichent des états sans données et des liens de parcours. Le checkout n’expose aucun champ personnel ou bancaire et indique clairement l’indisponibilité du traitement.

Les assets produits n’ont pas été repris : ils illustrent les enregistrements factices Gull et ne peuvent pas représenter le catalogue réel.

## Vérification

- `node --test apps/web/product-pages-migration.test.mjs apps/web/legacy-route-aliases.test.mjs` — **PASS**, 8/8.
- `npm.cmd test` — **PASS**, 140/140 ; `npm.cmd run lint` — **PASS** ; `git diff --check` — **PASS** (avertissements Git LF/CRLF uniquement).
- Références sources, cibles, protection serveur, distinctivité des quatre pages et absence de saisie de paiement sont couvertes par le test ciblé.
- **PARTIAL** : pas de contrat métier pour activer le catalogue ou les commandes ; audit visuel authentifié et mesures aux largeurs 360, 390, 768, 1024, 1440 et 1920 px à effectuer. Pas de build production relancé pour ce lot.

## Statut

`migrated-structure-data-source-pending` — structure livrée, données et workflows réels non activés.
