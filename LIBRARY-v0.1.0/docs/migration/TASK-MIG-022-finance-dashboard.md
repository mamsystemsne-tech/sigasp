# TASK-MIG-022 — Tableau Finance SYSCOHADA

## Correspondance

| Référence historique | Route LIBRARY |
|---|---|
| `TEMPLATE/apps/web/app/finance/page.jsx` et `TEMPLATE/apps/web/features/finance/FinanceDashboard.jsx` | `/finance` |

La recherche dans les sources Angular Gull compact et large ne trouve ni route ni composant Finance. La vue Next.js historique est donc la seule référence d’écran identifiée pour ce lot ; ses valeurs de démonstration ne sont pas reprises.

## Structure migrée

- Quatre indicateurs de trésorerie, créances, dettes et capitaux propres, sans montants tant qu’aucune source comptable n’est configurée.
- Bilan synthétique et compte de résultat avec états vides explicites.
- Les tableaux ne contiennent que les catégories et comptes de présentation ; aucun mouvement ou montant fictif n’est rendu.
- Route protégée par le layout serveur existant. Aucun accès à une API ou mutation métier n’est simulé.

## Validation

- **PASS** : test structurel et de protection `finance-migration.test.mjs`, suite web (106 tests), lint et build de production.
- **PASS** : accès authentifié, titre SYSCOHADA, deux panneaux attendus, état source comptable non connecté, montants vides et absence des valeurs de démonstration historiques.
- **PASS** : aucune largeur de document excédentaire aux viewports 360, 390, 768, 1024, 1440 et 1920 px. À 360 et 390 px, le tableau de bilan de 420 px reste contenu dans son wrapper de défilement horizontal.
- **En attente** : contrat comptable, modèle de données et source autorisée avant tout affichage de chiffres réels.

## Statut

`PARTIAL — structure et responsive validés ; source de données comptables non connectée.`
