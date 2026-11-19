# Plan d'exécution — Gull → TEMPLATE

L'exécution est organisée en TASK-000 → TASK-050. Les prompts atomiques sont sous `docs/codex-tasks/`.

## Ordre

```text
000–004  Discovery / audit
005–012  Architecture / shell / design system
013–024  UI
025–034  API / DB
035–036  Integration
037–041  Quality
042–045  Hardening
046–050  Release / acceptance
```

## Règle de passage

Une tâche doit être `PASS` avant la suivante, sauf exception documentée dans le rapport Codex.

## Rapport

Chaque TASK utilise le format défini dans `AGENTS.md` : STATUS, IMPLEMENTED, FILES, COMMANDS, RESULTS, VISUAL, ACCESSIBILITY, SECURITY, RISKS, NEXT.
