# TASK-001 — Inventaire exhaustif des sources

## Prompt Codex

Tu es l'agent de migration du projet TEMPLATE. Commence par établir un inventaire exhaustif et non destructif de toutes les sources Gull et assets disponibles.

### Actions
1. Vérifie le dépôt :
```bash
pwd
git status --short
find . -maxdepth 3 -type f | sort
```
2. Localise les archives :
```bash
find . -type f \( -name "*.zip" -o -name "*.tar.gz" \) -print
```
3. Inspecte les archives sans modifier les sources :
```bash
unzip -l Gull-layout-sidebar-large.zip
unzip -l Gull-layout-sidebar-compact.zip
unzip -l assets.zip
```
4. Si nécessaire, extrais-les sous `.migration/source/`.
5. Analyse l'arborescence, routes, composants, services, styles, scripts et assets.
6. Crée :
```text
docs/SOURCE-MANIFEST.json
docs/IMPLEMENTATION-INVENTORY.json
docs/MIGRATION.md
```

### Contraintes
- Ne supprime rien.
- Ne modifie pas les sources Gull.
- Ne suppose pas qu'un fichier est inutile sans l'avoir analysé.
- Documente les éléments inconnus au lieu de les ignorer.

### Validation
```bash
git status --short
```

### Acceptance
- Inventaire complet.
- Archives identifiées.
- Sources et assets traçables.
- Aucun fichier source détruit.
