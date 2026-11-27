# MIG-088 — shell Gull RTL

## Correspondance

- Source : `TEMPLATE/gull/html/src/blank-rtl.html`, page Blank et shell `layout-sidebar-large` avec `dir="rtl"`.
- Cible : direction commutable dans `AppShell`, disponible depuis la page protégée `/uikits/blank` avec un bouton accessible et un état `aria-pressed`.
- Le shell large et compact se déplace à droite en RTL, réserve l’espace côté droit au contenu et inverse aussi les rails/panneaux des menus. Le mode horizontal place son panneau de navigation depuis la droite. Revenir en LTR se fait avec le même bouton.
- Aucun contenu métier ni route duplicative n’est ajouté.

## Validation

- Tests ciblés RTL/shell/traçabilité : PASS, 9/9; suite complète : PASS, 174/174; lint : PASS; build : PASS, 115 routes; `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Contrôle navigateur clavier et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente. Le skill computer-use demande node_repl, non exposé ici; les paquets Playwright ne sont pas installés. Pas de validation visuelle revendiquée.
- La parité visuelle complète avec les styles Bootstrap RTL historiques n’est pas revendiquée; Gull charge son fichier RTL dédié en commentaire dans cette source.

## Statut

PARTIAL jusqu’à la validation navigateur responsive et la comparaison visuelle.
