# Codex Migration State

Le fichier `.migration/codex-state` contient la dernière TASK sélectionnée par l'orchestrateur.

## Utilisation

```bash
bash scripts/run-codex-migration.sh 000 000
bash scripts/run-codex-migration.sh 001 001
bash scripts/run-codex-migration.sh 002 002
```

Le runner s'arrête volontairement après avoir sélectionné une tâche. L'exécution du code reste sous le contrôle de Codex et de ses validations.

## Règle

Une TASK ne doit être considérée PASS qu'après vérification de ses critères d'acceptation et des commandes indiquées dans son prompt.
