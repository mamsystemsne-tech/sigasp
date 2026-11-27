# MIG-207 - parcours responsive catalogue et fiche produit

## Correspondance Gull

- `TEMPLATE/gull/html/src/product-list.html` → `/products`.
- `TEMPLATE/gull/html/src/product-detail.html` → `/product/[id]`.
- Les variantes layout1 à layout4 sont déjà associées aux routes dans `route-matrix.json`.

## Validation navigateur

- Produit temporaire réel créé pour le propriétaire connecté; sa présence est vérifiée dans le catalogue, sa fiche affiche ses champs, puis l’action existante permet de l’ajouter au panier.
- Playwright Chromium 1.65.0 : assertions PASS, 1/1. Catalogue et fiche contrôlés à 360, 390, 768, 1024, 1440 et 1920 px sans débordement; captures mobile et desktop réalisées. Les captures mobile ont été inspectées après attente de la fermeture animée de la barre latérale.
- Nettoyage du produit et du panier E2E vérifié en PostgreSQL. Le runner Windows reste actif après `ok 1`, ce qui rend son code de sortie PARTIAL.
- Les prix, médias produit certifiés, avis et contrat d’achat ne figurent pas dans le modèle courant; ces écarts gardent les routes au statut PARTIAL. Comparaison visuelle pixel par pixel avec les cinq éditions Gull encore requise.

## Statut

Comportement responsive cible vérifié; contrat commercial et comparaison source-cible en attente.
