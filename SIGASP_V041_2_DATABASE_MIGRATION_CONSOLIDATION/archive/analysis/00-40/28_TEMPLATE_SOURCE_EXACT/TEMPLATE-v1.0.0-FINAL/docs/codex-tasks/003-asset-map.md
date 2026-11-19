# TASK-003 — Cartographie et migration des assets

## Prompt Codex

Analyse tous les assets Gull et les nouveaux assets disponibles.

### Commandes
```bash
find .migration/source/assets -type f | sort
find .migration/source/large -type f | sort
find .migration/source/compact -type f | sort
```

### Actions
- Détecte les doublons.
- Identifie logos, avatars, illustrations, icônes, images, SVG, fonts et backgrounds.
- Recherche les références aux assets dans le code.
- Prépare les assets nécessaires sous :
```text
apps/web/public/gull-assets/
```
- Crée :
```text
docs/ASSET-MANIFEST.json
```

### Contraintes
- Ne pas supprimer les originaux.
- Ne pas remplacer arbitrairement une image par une autre.
- Préserver les noms lorsque cela facilite la fidélité.

### Acceptance
Tous les assets utilisés par les écrans migrés sont traçables et accessibles.
