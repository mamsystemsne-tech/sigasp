# TASK-MIG-016 — Dispositions de formulaires Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/form-layouts/form-layouts.component.html` et `.ts` | `/forms/layouts` | Référence Angular principale de l’édition large |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/forms/form-layouts/form-layouts.component.html` et `.ts` | `/forms/layouts` | Paire compacte ; HTML/TS identiques aux sources larges |
| `TEMPLATE/gull/html/src/form.layouts.html` | `/forms/layouts` | Référence HTML historique complémentaire |

## Structure et écarts

- Reprise des quatre dispositions Gull, y compris le groupe de boutons radio et la case à cocher de la disposition à étiquettes alignées à gauche.
- Le panneau « Form Inside Dropdown » est implémenté comme une divulgation clavier/souris avec un bouton `aria-expanded`.
- Les vues de connexion Gull sont présentées comme des exemples neutres ; les champs de mot de passe sont remplacés par un champ secondaire non sensible, sans connexion.
- Les boutons affichent seulement un retour local ; aucune donnée n’est transmise ni enregistrée.
- La route est protégée par le layout serveur partagé et accessible depuis la navigation Gestion. Aucun runtime n’est importé depuis `TEMPLATE/`.
- Les quatre variantes ont été recoupées contre le HTML Angular réel des deux éditions, pas uniquement contre l’export HTML historique.
- Les titres des quatre layouts, les contrôles radio/case à cocher et les instructions visibles sont localisés en français. La structure responsive conserve les dispositions source et leurs commandes restent locales.

## Validation

- `npm test` : **PASS**, 57 tests, incluant la correspondance Gull, les contrôles, le menu, la protection et l’absence de champ de mot de passe ou de soumission.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; `/forms/layouts` est rendu dynamiquement sous le layout protégé.
- Accès anonyme : **PASS**, redirection vers `/login?reason=unauthenticated`.
- Parcours navigateur authentifié : **PASS**, panneau déroulant, radio désactivé et retour local vérifiés ; aucune requête de mutation observée.
- Responsive navigateur authentifié après localisation : **PASS**, aucun débordement horizontal à 360, 390, 768, 1024, 1440 et 1920 px.
- Le compte temporaire de vérification a été supprimé après le parcours ; serveur local arrêté.
- La parité visuelle pixel-perfect n’est pas revendiquée.

## Statut

`MIGRATED — structure, divulgation interactive, neutralisation des champs sensibles, protection, tests et responsive authentifié validés ; aucune donnée n’est transmise.`
