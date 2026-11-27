# MIG-057 — barres de progression Gull

## Source et cible

- Source principale : `TEMPLATE/gull/html/src/progressbar.html`; quatre éditions shell supplémentaires sous `layout1` à `layout4`.
- Cible dédiée : `/uikits/progress`, protégée par le layout serveur partagé.
- Galerie statique de démonstration. Les valeurs illustratives ne représentent pas une progression métier.

## État

- Les huit groupes sont représentés, avec des rôles `progressbar`, bornes et valeurs ARIA.
- L’audit visuel MIG-209 a corrigé les valeurs initiales, la distinction entre barres étiquetées et sans texte, et les cinq exemples de segments.
- La validation visuelle/responsive est consignée dans [TASK-MIG-209-progress-visual-fidelity.md](./TASK-MIG-209-progress-visual-fidelity.md).

## Écarts assumés

- Aucune progression d’opération n’est connectée; la source Gull présente uniquement des valeurs fixes d’exemple.
- Les couleurs sémantiques sont ajustées pour conserver le contraste du texte sur les aplats.
