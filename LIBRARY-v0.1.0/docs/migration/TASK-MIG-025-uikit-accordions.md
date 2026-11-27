# TASK-MIG-025 — Accordéon Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/accordions/accordions.component.html` | `/uikits/accordions` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/accordions/accordions.component.html` | `/uikits/accordions` |

Les deux vues ont le même accordéon exclusif, le premier panneau ouvert au chargement, et les onglets Example/Code. L’HTML actif contient les panneaux « Accordion », « Fancy title » et « Simple ». Le champ `code` des deux composants TypeScript expose toutefois un ancien exemple distinct avec un panneau « Disabled », absent de cette vue active. La cible affiche maintenant ces libellés en français sans changer les identifiants des panneaux.

## Comportements migrés

- Onglets Example et Code, avec navigation clavier par flèches, Home et End.
- Trois panneaux issus de la vue active ; seul le premier est ouvert initialement, l’ouverture d’un autre referme le précédent et l’élément ouvert peut être replié.
- Titres riches accessibles, attributs `aria-expanded`, `aria-controls` et région liée à son déclencheur.
- Déplacement clavier entre les déclencheurs d’accordéon avec flèches, Home et End.
- Le code présenté est un court exemple React local correspondant au comportement actif ; le snippet Angular historique est signalé comme désynchronisé, sans réintroduire Angular.
- Le texte latin de remplissage Gull est remplacé par de courtes descriptions neutres.
- Les libellés visibles « Exemple », « Accordéon » et « Titre enrichi » sont localisés ; le code affiché utilise toujours les identifiants stables et son comportement correspond à la vue active.

## Validation

- Tests de parité HTML compact/large, comportement exclusif, premier panneau actif, onglets/code et protection : **PASS**, 3/3 (`node --test apps/web/ui-kit-alerts-accordions.test.mjs`).
- Suite web : **PASS**, 109/109 (`npm test --workspace @library/web`).
- Lint : **PASS** (`npm run lint --workspace @library/web`).
- Build Next.js production : **PASS** (`npm run build --workspace @library/web`).
- La route sans session redirige vers la connexion : **PASS**, HTTP 307.
- Production navigateur : premier panneau ouvert, ouverture d’un autre panneau exclusif, affichage de Code, navigation clavier par ArrowRight et Home et déplacement clavier entre les accordéons : **PASS** (activation par Playwright/DOM).
- Responsive document aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : **PASS**, aucun débordement.
- Responsive navigateur authentifié après localisation : **PASS** aux six largeurs, sans débordement. Clic, clavier `End` puis `Espace`, panneau exclusif et onglet Code : **PASS**.
- Après la présente reprise des libellés : test ciblé 5/5, suite web 134/134, lint et build **PASS**. La vérification visuelle responsive doit être répétée pour les nouveaux intitulés.

## Statut

`PARTIAL — vue active, exclusivité, onglets, code, ARIA, navigation clavier et responsive précédent restent vérifiés ; les libellés localisés passent les tests ciblés 5/5. L’inspection visuelle responsive après localisation reste à refaire.`
