# MIG-053 — Rapprochement des références HTML Gull

## Objectif

Relier des pages HTML Gull aux routes UI Kit déjà présentes quand le contenu de la source et le rôle de l’écran cible concordent, sans créer de route doublon ni modifier `TEMPLATE/`.

## Correspondances vérifiées

| Source HTML | Route cible | Preuve inspectée |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/accordion.html` | `/uikits/accordions` | La source présente Accordion, groupe, icônes et contrôles; l’écran existant expose les panneaux et onglets accessibles. |
| `TEMPLATE/gull/html/src/badges.html` | `/uikits/badges` | La source est la page Badges; l’écran existant présente les variantes de badges. |
| `TEMPLATE/gull/html/src/b4.borders.html` | `/uikits/borders` | La source est Bootstrap Utilities et montre les exemples de bordures; l’écran cible est la route utilitaires de bordure. |
| `TEMPLATE/gull/html/src/loaders.html` | `/uikits/loaders` | Les deux pages portent sur les loaders Gull. |
| `TEMPLATE/gull/html/src/popover.html` | `/uikits/popover` | Les deux pages portent sur les popovers Gull. |

## Changements et validation

- Ajout des chemins source à `source_reference` des cinq routes existantes.
- Ajout de `apps/web/html-reference-traceability.test.mjs` pour vérifier titre source, présence de la cible et traçabilité dans la matrice.
- Aucun statut de migration n’est promu par ce rapprochement; les états et validations comportementales restent ceux déjà consignés dans la matrice.
- `TEMPLATE/` reste inchangé.

## Limites

Cette vérification automatise l’existence et l’identité des références, pas la parité visuelle. Les validations responsives ouvertes dans les lots antérieurs restent ouvertes.
