# MIG-052 — Grille tarifaire Gull

| Source Gull | Route cible | Éléments |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/pricing-table.html` | `/uikits/pricing` | Cartes d’offres et tableau comparatif |

Les prix, quotas, fonctionnalités, noms d’offres et actions d’achat de la démo ne représentent pas un contrat LIBRARY. La page conserve seulement la structure, affiche des valeurs « à définir » et désactive les actions jusqu’à ce qu’un catalogue commercial soit approuvé.

## Validation

- Tests ciblés Pricing/FAQ + aliases : **PASS**, 8/8 ; suite web : **PASS**, 151/151 ; lint et diff-check : **PASS** (avertissements Git LF/CRLF uniquement).
- Revue responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : à effectuer.
- **PARTIAL** : modèle commercial absent ; aucune souscription activée ; build production non lancé pour ce lot.
