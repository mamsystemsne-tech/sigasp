# ADR-0010 — Transferts immédiats entre entrepôts

Statut : accepté pour l'incrément initial inter-entrepôts.

## Contexte

Le transfert initial impose que les emplacements source et destination
appartiennent au même entrepôt. Le besoin inter-entrepôts doit préserver les
mouvements append-only, l'isolation tenant, l'idempotence et l'exécution
atomique; les étapes logistiques d'expédition/réception et la gestion du stock
en transit ne sont pas encore modélisées.

## Décision

- Un transfert peut relier deux emplacements actifs de deux entrepôts du même
  tenant. `warehouse_id` reste l'entrepôt source; `destination_warehouse_id`
  identifie l'entrepôt destination.
- L'exécution réalise, dans une seule transaction tenant-scoped, une sortie
  source et une entrée destination pour chaque ligne. Les deux côtés
  réussissent ou échouent ensemble; aucune quantité en transit n'est créée.
- Les soldes source sont vérifiés immédiatement avant écriture. Les
  emplacements et produits sont verrouillés dans un ordre déterministe.
- L'audit identifie les deux entrepôts et emplacements. Les FK composites
  garantissent que chaque emplacement appartient à son entrepôt attendu.
- Un trigger append-only protège aussi l'entrepôt destination des modifications
  directes, y compris combinées à une transition terminale.
- Le workflow facultatif existant peut bloquer l'exécution jusqu'à
  approbation; aucune étape d'expédition ou réception n'est ajoutée.

## Conséquences

Cette tranche convient uniquement aux transferts enregistrés comme un
déplacement immédiat et indivisible. Elle ne modélise ni transport, ni
réception différée, ni réception partielle, ni écart, ni annulation après
exécution. Ces scénarios exigeront un état métier et un audit distincts avant
d'être activés.

## Migration et retour arrière

La migration forward-only `202611170002_cross_warehouse_transfers.js`
rétro-remplit l'entrepôt destination des transferts existants avec l'entrepôt
source et remplace les FK de même entrepôt par des FK composites distinctes.
Les migrations historiques ne sont pas modifiées. Son `down` ne peut rétablir
la contrainte historique si des transferts inter-entrepôts existent; il est
réservé aux bases jetables sans telles lignes.
