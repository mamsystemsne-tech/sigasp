# TASK-MIG-024 — Boutons de chargement Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/buttons-loading/buttons-loading.component.html` | `/uikits/buttons-loading` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/buttons-loading/buttons-loading.component.html` | `/uikits/buttons-loading` |

Les deux éditions comportent les mêmes groupes `Gull Custom Loading Buttons` et `Ladda Buttons`, chacun avec huit couleurs. Le composant Gull désactive le bouton actif et le réactive après trois secondes.

## Comportements migrés

- Deux groupes de huit variantes, chacun déclenchant son propre état de chargement.
- Le bouton actif est désactivé, annonce `aria-busy` et indique le chargement avec spinner et texte.
- L’état revient à la normale après trois secondes ; les minuteurs sont nettoyés au démontage.
- Aucun formulaire, envoi réseau ni action métier fictive n’est associé à ces boutons.
- Route protégée par le layout serveur partagé.
- Les couleurs, titres, états de chargement et commandes sont localisés en français ; les identifiants de variantes et temporisations restent stables. `TEMPLATE/gull/html/src/ladda.button.html` sert de référence pour le groupe Ladda uniquement.

## Validation

- Tests comparant les références compact/large, les 16 variantes, le délai, l’état désactivé et le nettoyage : **PASS**, 10/10 (`node --test apps/web/ui-kit-remaining-pages.test.mjs`).
- Suite web complète : **PASS**, 108/108 (`npm test --workspace @library/web`).
- Lint : **PASS** (`npm run lint --workspace @library/web`).
- Build Next.js production : **PASS** (`npm run build --workspace @library/web`).
- La route anonyme redirige vers la connexion : **PASS**, HTTP 307.
- Production navigateur : les 16 boutons et leurs deux groupes sont visibles. Un clic DOM sur un bouton montre `Loading...`, spinner, `disabled` et `aria-busy=true`, puis restaure `Click me` et `aria-busy=false` après 3,1 s : **PASS**.
- Responsive document : six largeurs (360, 390, 768, 1024, 1440, 1920 px), sans débordement : **PASS**.
- Après localisation, tests ciblés des pages UI kit : **PASS**, 11/11.
- Validation globale après ce lot : suite web **PASS**, 130/130 ; lint **PASS** ; build de production **PASS**.
- Responsive navigateur authentifié après localisation : **PASS** aux six largeurs, sans débordement. Le clic active le chargement, désactive le bouton et l’état revient après trois secondes : **PASS**.

## Statut

`MIGRATED — 16 états interactifs, temporisation, accessibilité de chargement, protection et responsive authentifié validés ; exemples sans action métier.`
