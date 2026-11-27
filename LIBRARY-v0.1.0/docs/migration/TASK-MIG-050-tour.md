# MIG-050 — Parcours guidé Gull

| Source Gull | Route cible | Reprise |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/tour.html` + `assets/js/es5/hopscotch.script.js` | `/uikits/tour` | Démarrage, trois étapes, précédent/suivant, fermeture et extrait de configuration |

Le parcours montre les sections de cette page au moyen d’un état local ; aucun Hopscotch/jQuery n’est chargé et il ne prétend pas guider l’utilisateur à travers des fonctionnalités métier inexistantes. Les textes et la configuration restent statiques.

## Validation

- Tests ciblés Tour/Upload/FAQ/Pricing + aliases : **PASS**, 8/8 ; suite web après MIG-052 : **PASS**, 151/151 ; lint et diff-check : **PASS** (avertissements Git LF/CRLF uniquement).
- Revue navigateur clavier/responsive aux six largeurs : à effectuer.
- **PARTIAL** jusqu’à validation navigateur ; build de production non exécuté pour ce lot.
