# MIG-042 — Références typographie et utilitaires Bootstrap

| Source Gull | Route cible dédiée |
| --- | --- |
| `TEMPLATE/gull/html/src/typography.html` | `/uikits/typography` |
| `TEMPLATE/gull/html/src/b4.colors.html` | `/uikits/colors` |
| `TEMPLATE/gull/html/src/b4.display.html` | `/uikits/display` |
| `TEMPLATE/gull/html/src/b4.flex.html` | `/uikits/flex` |

Les écrans préservent leur identité comme pages séparées sous le layout serveur protégé. Les exemples sont statiques et visuels ; pas de données métier, de runtime Bootstrap ou d’import de code `TEMPLATE/`.

## Validation

- Test ciblé : `node --test apps/web/bootstrap-reference-migration.test.mjs apps/web/legacy-route-aliases.test.mjs` — **PASS**, 7/7.
- Suite web : **PASS**, 141/141 ; `npm.cmd run lint` — **PASS** ; `git diff --check` — **PASS** (avertissements Git LF/CRLF uniquement).
- **PARTIAL** jusqu’à revue navigateur authentifiée et contrôle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px. Les cas d’affichage responsive sont représentés par utilitaires CSS ; comportement visuel réel à confirmer. Build de production non exécuté pour ce lot.
