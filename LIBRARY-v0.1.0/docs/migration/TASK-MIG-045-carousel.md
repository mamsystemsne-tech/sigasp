# MIG-045 — Carrousel Gull HTML

| Source Gull | Route cible | Variantes reprises |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/carousel.html` | `/uikits/carousel` | Contrôles, indicateurs, légende, fondu, intervalle, pause au survol, boucle et clavier |

Le carrousel rend huit exemples séparés dans un écran protégé. Les photos de produits Gull ne sont pas reprises, car elles illustrent des données de catalogue fictives ; des panneaux abstraits gardent l’attention sur le comportement du composant. Aucun runtime Bootstrap/jQuery n’est exécuté.

## Validation

- Test ciblé : **PASS**, 7/7 ; suite web : **PASS**, 144/144 ; lint et diff-check : **PASS** (avertissements Git LF/CRLF uniquement).
- Contrôle authentifié aux six largeurs requises et test manuel du clavier/timer : à effectuer.
- **PARTIAL** jusqu’à contrôle navigateur ; build production non lancé pour ce lot. La variante fondu respecte `prefers-reduced-motion`.
