# MIG-047 — Menus déroulants Gull

| Source Gull | Route cible | Variantes |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/dropdown.html` | `/uikits/dropdowns` | Menu bas, aligné à droite, dropup, gauche/droite et items actifs/désactivés |

La page est protégée côté serveur et s’appuie sur `<details>/<summary>` natifs pour l’ouverture au clavier et la sémantique de divulgation. Les actions sont locales et mettent à jour une confirmation dans la page ; aucun lien factice ne navigue et aucun runtime Bootstrap n’est repris.

## Validation

- Test ciblé : **PASS**, 7/7 ; suite web : **PASS**, 147/147 ; lint et diff-check : **PASS** (avertissements Git LF/CRLF).
- Audit visuel/authentifié et contrôle clavier aux largeurs 360, 390, 768, 1024, 1440, 1920 px : à effectuer.
- **PARTIAL** jusqu’à validation navigateur ; build de production non exécuté pour ce lot.
