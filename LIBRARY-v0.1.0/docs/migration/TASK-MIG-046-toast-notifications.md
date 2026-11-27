# MIG-046 — Notifications toast Gull

| Source Gull | Route cible | Fonctionnalités |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/bootstrap.toast.html` | `/uikits/bootstrap-toast` | Toast persistant et toast à fermeture automatique |
| `TEMPLATE/gull/html/src/toastr.html` | `/uikits/toastr` | Types, positions, durée, fermeture, progression, effacement, transition et mode persistant |

Les deux références restent des écrans distincts. L’affichage est local au navigateur : aucun événement ne part vers un service externe et aucune dépendance Bootstrap/jQuery/Toastr n’est chargée. Les timers sont nettoyés à la fermeture ou au démontage du composant.

## Validation

- Test ciblé : **PASS**, 7/7 ; suite web : **PASS**, 145/145 ; lint et diff-check : **PASS** (avertissements Git LF/CRLF).
- Audit navigateur aux six largeurs, clavier et préférence `prefers-reduced-motion` : à effectuer.
- **PARTIAL** jusqu’à validation visuelle/comportementale ; build production non exécuté pour ce lot.
