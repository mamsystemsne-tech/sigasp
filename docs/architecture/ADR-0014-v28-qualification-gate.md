# ADR-0014 — Environnement de qualification V28 et plancher de couverture

Statut : accepté sous délégation explicite du demandeur, le 19 novembre 2026.

## Contexte

La certification V28 devait fixer un environnement de qualification réversible
et préciser si la mesure de couverture unitaire pouvait être utilisée comme
gate. Les 83 tests unitaires mesuraient 32,37 % de statements, 33,27 % de
lignes, 33,74 % de branches et 21,57 % de fonctions. La suite d'intégration
utilise PostgreSQL 16 et ne peut pas être remplacée par SQLite.

## Décision

- L'environnement de qualification autorisé pour cette gate est local et
  jetable : PostgreSQL 16 en conteneur Docker isolé et conteneurs API/migration
  isolés, sans données ni secrets de production.
- La couverture Vitest de `src/**/*.js` impose un plancher anti-régression de
  32 % statements, 33 % lignes, 33 % branches et 21 % fonctions. Les valeurs
  sont les mesures unit-only du 19 novembre 2026 arrondies vers le bas au
  pourcentage entier.
- Cette garde est une décision technique de non-régression, pas un objectif de
  qualité métier, une preuve de couverture des intégrations ou E2E, ni une
  approbation de release production.
- Toute validation de production reste conditionnée à un environnement cible
  identifié, à des paramètres opérationnels approuvés et aux gates de
  certification restantes.

## Conséquences

- Les exécutions unitaires avec `--coverage` échouent si un des quatre planchers
  n'est pas atteint.
- Le plancher pourra être relevé sur décision ultérieure; il ne doit pas être
  interprété comme une cible suffisante de tests.
- Les tests PostgreSQL demeurent exécutés sur PostgreSQL 16 jetable. Aucune
  migration historique ni donnée de production n'est utilisée.

## Preuves et références

- [Stratégie de tests](../testing/TEST-STRATEGY.md)
- [Rapport de certification V28](../roadmap/V28-CERTIFICATION-REPORT.md)
- `npm run test:unit --workspace @sigasp/api -- --coverage` : 83 tests passés;
  couverture 32,37 % statements, 33,27 % lignes, 33,74 % branches et 21,57 %
  fonctions.
