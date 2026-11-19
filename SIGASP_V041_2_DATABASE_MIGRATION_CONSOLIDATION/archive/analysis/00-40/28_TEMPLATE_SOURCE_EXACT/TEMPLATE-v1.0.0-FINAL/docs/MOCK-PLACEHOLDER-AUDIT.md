# Audit mock / placeholder — TASK-036 follow-up

Date: 2026-08-24. Recherche effectuée dans `apps/` avec les termes `mock|fake|dummy|fixture|placeholder|lorem|test@example.com|demo`.

## Résultat

| Emplacement | Indicateur | Décision |
|---|---|---|
| `apps/web/components/forms/TagInput.jsx` | valeurs initiales / liste de pays | Démonstration autonome du composant UI Kit, sans entité ni contrat backend associé. Elle ne masque aucune erreur d’intégration métier. |
| `apps/web/app/forms/input-groups/page.jsx` | `placeholder` | Exemple de contrôle UI ; aucun état métier. |
| `apps/*/test*` | `jest.mock` | Doubles explicitement limités aux tests. |
| `apps/web/public/gull-assets/**` | mots dans bundles CSS/JS legacy | Sources/assets Gull non exécutés par les composants Next.js migrés ; non modifiés pour préserver la traçabilité des sources. |

Les données métier affichées par auth, users, dashboard, invoices, messages, calendar, chat et contacts proviennent désormais des endpoints NestJS. Aucun fallback de données fictives n’est présent dans ces modules.
