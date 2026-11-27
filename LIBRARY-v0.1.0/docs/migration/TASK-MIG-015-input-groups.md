# TASK-MIG-015 — Groupes de champs Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/input-groups/input-groups.component.html` et `.ts` | `/forms/input-groups` | Source Angular principale large |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/forms/input-groups/input-groups.component.html` et `.ts` | `/forms/input-groups` | Paire compacte ; HTML/TS identiques aux sources larges |
| `TEMPLATE/gull/html/src/form.input.group.html` | `/forms/input-groups` | Référence HTML historique complémentaire |

## Structure et écarts

- Les groupes d’exemple reprennent le préfixe `@`, le suffixe `@example.com`, le préfixe d’URL, le montant avec `$` et `.00`, et une zone de texte.
- Les deux champs fichier Gull sont représentés avec un libellé explicite et le nom du fichier sélectionné.
- Le choix de fichier reste local au navigateur ; aucun téléversement, stockage ou envoi de formulaire n’est connecté.
- Les variantes Angular large/compact ont été comparées directement ; le contrôleur Gull n’ajoute aucun traitement métier.
- Les contrôles sont intégrés dans des composants Tailwind/HTML natifs ; aucun runtime Gull ou import depuis `TEMPLATE/` n’est utilisé.
- La route utilise le layout protégé partagé et est accessible depuis le menu Gestion.
- Les titres et libellés de section sont localisés en français, en conservant les exemples d’addons issus du HTML historique (`@`, domaine, URL, devise, zone de texte et fichier local).

## Validation

- `npm test` : **PASS**, 55 tests, incluant la correspondance à Gull, la navigation, la protection et l’absence d’envoi.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; `/forms/input-groups` est rendue dynamiquement sous le layout protégé.
- Accès anonyme : **PASS**, redirection vers `/login?reason=unauthenticated`.
- Parcours navigateur authentifié : **PASS**, sélection locale d’un fichier affichée avec confirmation qu’aucun téléversement n’a eu lieu ; aucune requête de mutation réseau observée.
- Responsive navigateur authentifié après localisation : **PASS**, aucun débordement horizontal à 360, 390, 768, 1024, 1440 et 1920 px.
- Le compte temporaire de vérification a été supprimé après le parcours ; serveur local arrêté.
- La parité visuelle pixel-perfect n’est pas revendiquée.

## Statut

`MIGRATED — structure, sélection locale, protection, tests et responsive authentifié validés ; aucune transmission de fichier n’est revendiquée.`
