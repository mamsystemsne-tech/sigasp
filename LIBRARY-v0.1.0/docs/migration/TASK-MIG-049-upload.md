# MIG-049 — Sélection de fichiers Gull

| Source Gull | Route cible | Variantes |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/upload.html` et `assets/js/dropzone.script.js` | `/uikits/upload` | Unique, multiple, bouton, limite 1 Mo/4 fichiers, images seulement, retrait/prévisualisation |

Les contraintes viennent de la configuration Dropzone de démonstration. Le traitement est limité au navigateur : aucune requête, aucun stockage et aucune donnée de fichier ne quitte la page. Les aperçus d’images utilisent des Object URLs révoquées lors du retrait ou démontage. Ces contrôles client ne constituent pas un upload serveur réel.

## Validation

- Test ciblé : **PASS**, 7/7 ; suite web après MIG-050 : **PASS**, 149/149 ; lint et diff-check : **PASS** (avertissements Git LF/CRLF uniquement).
- Validation des Object URLs, drag/drop, navigation clavier et responsive : à faire en navigateur.
- **PARTIAL** : aucun contrat/API d’upload n’est configuré ; pas de build de production ni vérification navigateur de ce lot.
