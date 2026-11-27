# MIG-048 — Info-bulles Gull HTML

| Source Gull | Route cible | Variantes |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/tooltip.html` | `/uikits/tooltips` | Placements, boutons colorés, déclenchement clic/focus/survol/manuel et options |

Les infobulles sont du texte sûr lié aux déclencheurs par `aria-describedby`; elles fonctionnent avec le focus clavier et se ferment avec Escape pour le mode clic/manuel. Le HTML de contenu de démonstration Gull n’est pas injecté. La route reste sous authentification serveur.

## Validation

- Tests Tooltip + Dropdown et alias : **PASS**, 8/8 ; suite web : **PASS**, 147/147 ; lint et diff-check : **PASS** (avertissements Git LF/CRLF).
- Contrôle navigateur clavier, contraste, responsive et mouvement réduit : à effectuer.
- **PARTIAL** jusqu’à la validation visuelle ; build de production non exécuté pour ce lot.
