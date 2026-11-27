# TASK-MIG-029 — Alerts Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/alerts/alerts.component.html` et `.ts` | `/uikits/alerts` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/alerts/alerts.component.html` et `.ts` | `/uikits/alerts` |
| `TEMPLATE/gull/html/src/alerts.html` | `/uikits/alerts` | Référence HTML historique |

Les deux éditions concordent : bannière principale fermable, deux groupes de quatre déclencheurs toastr (avec et sans barre de progression), six alertes bootstrap et six alertes de type carte, chacune fermable.

## Comportements migrés

- Bannière et deux listes d’alertes disposent d’états locaux indépendants ; fermer un élément ne soumet aucune donnée.
- Chaque déclencheur lance une notification temporaire de trois secondes. Le second groupe ajoute une barre de progression et une fermeture manuelle.
- Les temporisateurs sont nettoyés lors de la fermeture de la notification et au démontage du composant.
- Les messages sont génériques et présentent des exemples d’interface, sans données métier, appel réseau ni persistance.
- Rôles de notification, libellés des commandes de fermeture et états de focus sont exposés pour l’accessibilité.
- L’anneau de focus global est un fallback de faible spécificité : il ne remplace pas les couleurs de focus explicitement définies par les composants. Les loaders et la barre de progression désactivent leurs animations lorsque `prefers-reduced-motion` est actif.
- Titres, libellés de types et commandes sont localisés en français ; les identifiants des types restent stables pour les classes et rôles ARIA.

## Validation

- Parité des deux références Gull, six types d’alerte, huit déclencheurs (deux groupes de quatre), fermeture indépendante et nettoyage des temporisateurs : **PASS** (`node --test apps/web/ui-kit-alerts-accordions.test.mjs`, 4/4).
- Suite web complète : **PASS**, 114/114 (`npm test --workspace @library/web`).
- Lint et build de production : **PASS** (`npm run lint --workspace @library/web`, `npm run build --workspace @library/web`).
- Protection en production : **PASS**, accès anonyme redirigé HTTP 307 vers la connexion.
- Animation de progression désactivée en mode `prefers-reduced-motion: reduce`.
- Cascade de focus vérifiée par un test de régression : le fallback global ne supplante pas la couleur Tailwind propre au bouton.
- Reprise navigateur authentifiée : un défaut runtime a été détecté sur les types `primary` et `dark` (icône absente, faisant planter `AlertList`) ; des icônes explicites ont été ajoutées et une régression a été créée.
- Après correction : bannière et toast de succès fermés indépendamment, toast de danger rendu avec son rôle d’alerte, page sans débordement aux six largeurs et aperçus mobile/bureau contrôlés.
- Aucun écart pixel-perfect n’est revendiqué.

## Statut

`PASS — les six variantes d’alerte s’affichent sans erreur ; fermeture indépendante, toast et responsive vérifiés en navigateur authentifié.`
