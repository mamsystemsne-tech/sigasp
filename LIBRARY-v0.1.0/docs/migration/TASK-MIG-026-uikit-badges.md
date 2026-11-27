# TASK-MIG-026 — Badges Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/badges/badges.component.html` | `/uikits/badges` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/badges/badges.component.html` | `/uikits/badges` |

Les deux références présentent les mêmes cinq familles : badges outline, réguliers, pills, pills avec padding et liens. Les variantes de couleur sont Primary, Secondary, Success, Danger, Warning, Info, Light et Dark ; les badges outline ne comportent pas de variante Light.

## Comportements migrés

- Cinq exemples de styles, sans données métier ni mutation.
- Huit variantes de couleur, avec la variante Light omise du groupe outline comme dans Gull.
- Les liens de démonstration pointent vers la section d’exemples locale plutôt que vers le `href="#"` inerte de Gull.
- Les styles de focus et l’espacement permettent l’usage clavier et le retour à la ligne en vue étroite.
- Route protégée par le layout serveur existant.
- Les titres des cinq familles et les libellés visibles des huit variantes de couleur sont localisés en français ; les identifiants et classes de variantes restent inchangés.

## Validation

- Tests comparant les deux références aux cinq familles et aux huit couleurs : **PASS**, 5/5 (`node --test apps/web/ui-kit-badges-modals-rating.test.mjs`).
- Suite web complète : **PASS**, 110/110 (`npm test --workspace @library/web`).
- Lint et build de production : **PASS** (`npm run lint --workspace @library/web`, `npm run build --workspace @library/web`).
- La route anonyme redirige vers la connexion : **PASS**, HTTP 307.
- Production navigateur : les cinq groupes sont présents avec respectivement 7, 8, 8, 8 et 8 variantes (39 badges). Les huit ancres locales sont réelles et ne contiennent pas de `href="#"`.
- Responsive document : 360, 390, 768, 1024, 1440 et 1920 px, sans débordement horizontal : **PASS**.

## Statut

`PARTIAL — test ciblé 7/7, suite 134/134, lint et build PASS pour les libellés français ; la validation responsive visuelle après localisation reste à rejouer.`
