# TASK-MIG-017 — Saisie de tags Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/tag-inputs/tag-inputs.component.html` et `.ts` | `/forms/tags` | Source Angular principale large : tags et autocomplétion |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/forms/tag-inputs/tag-inputs.component.html` et `.ts` | `/forms/tags` | Paire compacte ; template et contrôleur identiques aux sources larges |
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/shared/services/data-layer.service.ts` et `shared/inmemory-db/countries.ts` (idem compact) | `/forms/tags` | Source des pays de démonstration ; l’API Gull n’est pas connectée à LIBRARY |
| `TEMPLATE/gull/html/src/tag.input.html` et `assets/js/tagging.script.js` | `/forms/tags` | Référence HTML historique complémentaire pour les variantes de tags |

## Structure et écarts

- Trois variantes : tags préexistants avec comparaison sans distinction de casse, tags sensibles à la casse et variante avec liste locale de mots réservés.
- Entrée et virgule ajoutent un tag ; les boutons associés permettent de retirer un tag, et Retour arrière retire le dernier tag lorsque le champ est vide.
- Les messages annoncent les doublons et les refus ; aucune donnée n’est transmise ou enregistrée.
- Le catalogue statique complet (243 paires nom/code) de `CountryDB` est repris dans LIBRARY, sans importer leur runtime. Le libellé source `Suridisplay` (`SR`) est corrigé en `Suriname`; les sources Gull restent intactes et le test documente cette normalisation isolée.
- L’autocomplétion est reprise via un `datalist` natif et la liste complète est incluse comme options locales ; `/api/countries` n’existe pas côté LIBRARY et n’est ni simulée ni appelée.
- La route est protégée par le layout serveur partagé et activée dans la navigation Gestion.
- Les noms de variantes sont localisés en français. Les mots refusés sont également des exemples français ; l’autocomplétion garde des noms de pays statiques comme données de formulaire, sans appel API.

## Validation

- `npm test` : **PASS**, y compris les tests de structure, parité des variantes Angular, comportement de tags, menu et protection.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; `/forms/tags` est rendu dynamiquement sous le layout protégé.
- Accès anonyme : **PASS**, redirection vers `/login?reason=unauthenticated`.
- Parcours navigateur authentifié : **PASS**, doublon insensible à la casse refusé, tag ajouté par virgule et retiré, casse sensible vérifiée, mot réservé bloqué ; aucune requête de mutation observée.
- Responsive navigateur authentifié après ajout de l’autocomplétion : **PASS** aux largeurs 360, 390, 768, 1024, 1440 et 1920 px, sans débordement horizontal.
- Interactions navigateur : doublon insensible à la casse refusé, ajout par virgule et suppression vérifiés ; la liste de suggestions locale reste sans requête réseau.
- Après localisation : test ciblé des tags — **PASS**, 2/2 ; lint web — **PASS**.
- La parité du catalogue de pays est vérifiée par comparaison exhaustive des 243 entrées nom/code avec `CountryDB` dans Gull compact et large ; aucun appel réseau n’est utilisé.
- La correction `Suridisplay` → `Suriname` est vérifiée avec le code `SR`; les deux sources Gull conservent le texte d’origine.
- Après correction, le navigateur authentifié rend 243 options et affiche `Suriname` (code vérifié via la source), sans conserver le libellé fautif : **PASS**.
- En navigateur authentifié, les 243 options sont rendues dans le `datalist`, de Afghanistan à Zimbabwe ; la saisie et la validation de `Zimbabwe` l’ajoutent comme tag. Le tag long `United States Minor Outlying Islands` reste utilisable, sans débordement horizontal aux six largeurs CSS 360, 390, 768, 1024, 1440 et 1920 px.
- Le compte temporaire de vérification a été supprimé après le parcours ; serveur local arrêté.
- La parité visuelle pixel-perfect n’est pas revendiquée.

## Statut

`PARTIAL — variantes localisées, interactions locales, catalogue statique complet de 243 pays et responsive authentifié validés ; le service API Gull reste non connecté et les tags ne sont pas persistés.`
