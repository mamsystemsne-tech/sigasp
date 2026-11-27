# Audit des manifestes et de la couverture — 2026-11-17

## Sources consultées

- Références historiques : `TEMPLATE/docs/SOURCE-MANIFEST.json`, `ROUTE-MAP.json`, `IMPLEMENTATION-INVENTORY.json`, `ASSET-MANIFEST.json` et `API-CONTRACTS.md`. Les cinq fichiers datent du 2026-10-19 au plus tard; leurs dates d’audit sont antérieures et ne prouvent pas la couverture actuelle.
- Sources Gull HTML sous `TEMPLATE/gull/html/src/`, matrice courante `docs/migration/route-matrix.json`, pages cibles et tests sous `apps/web/`.
- Aucun fichier de référence ou cible référencé dans la matrice n’est manquant. Les seules pages HTML non reliées sous `TEMPLATE/gull/html/src/` sont `index.html` et `landing.html`, exclues comme pages marketing par MIG-081.

## Couverture actuelle

- 467 fichiers HTML dans `TEMPLATE/gull/html/src/` et 104 routes dans la matrice racine.
- 516 chemins HTML Gull distincts sont référencés quand on inclut les variantes et les anciens répertoires Angular.
- La matrice compte 29 routes `ui-structure-migrated-validation-pending`, 30 routes `migrated-partial-*` et 56 validations portant un marqueur visuel en attente. Les statuts partiels demeurent distincts des validations complètes.
- Les totaux du JSON correspondent à ses routes : 104 sources, 75 entrées hors `in-progress` et `ui-structure-migrated-validation-pending`, 0 `in-progress`, 29 `pending`. Le compteur « hors pending » inclut les routes partielles et ne certifie pas leur complétude.

## Lots validés ou avancés

- MIG-209 : `/uikits/progress` reprend les 49 barres des cinq éditions source, dont le zéro vide et les cinq groupes segmentés. Captures source/cible inspectées à 360/1440; passe Playwright des 34 routes encore pending et du détail Progress aux six largeurs, sans débordement.
- MIG-210 : `/uikits/typography` couvre cinq sections. Les cinq éditions partagent les sections, deux citations et trois styles display. La source principale et la cible sont comparées visuellement à 360/1440; le responsive cible est contrôlé aux six largeurs. Les shells layout1/2/3/4 restent à examiner.
- MIG-211 : `/uikits/colors` reprend les dix couleurs de texte, dix liens et neuf fonds `b4.colors.html` avec les valeurs du thème Gull `lite-purple`, en plus des dix palettes de neuf nuances. La passe Chromium contrôle contenu, couleurs primaires calculées et absence d’overflow; les captures source/cible à 360/1440 sont inspectées. Les shells layout1/2/3/4 restent à examiner.
- MIG-212 : `/uikits/display` reprend les deux groupes de panneau, les exemples inline/block, les 12 cas responsives, les neuf utilitaires print et leurs snippets. Source/cible inspectées à 360/1440 et cible vérifiée aux six largeurs; aucune édition alternative de `b4.display.html` n’existe.
- MIG-213 : `/uikits/flex` reprend les deux groupes de panneau, les comportements flex/direction inversée, dix classes de display responsives, vingt classes de direction et les exemples print. La source Gull et la cible sont inspectées à 360/1440; le responsive cible passe aux six largeurs.
- Suite web 232/232, ESLint et build production 117 routes : PASS. Les commandes Playwright des lots détaillés produisent `ok 1`; le runner Windows ne termine pas après assertion, donc leur exit est PARTIAL.
- MIG-084 : `/uikits/board` reprend les quatre positions Gull, dont le second Review, en états vides sans cartes ou actions fictives. La feuille layout3 référence `src/dist-assets` absent; la feuille de thème disponible est injectée uniquement dans Playwright pour les captures. La cible passe les limites géométriques et l'absence d'overflow aux six largeurs; source/cible inspectées à 360/1440. Test ciblé 2/2, suite 232/232, lint et build 117 routes passent. Les gestes d'édition/déplacement restent liés à un contrat Board absent; runner Playwright `ok 1`, exit PARTIAL.
- MIG-058 : `/uikits/sliders` a été étendue puis vérifiée en Chromium : plages bornées clavier, valeurs non linéaires, repères, variantes couleur/taille et contrôles verticaux; aucune surcharge horizontale cible aux six largeurs et captures source/cible inspectées à 360/1440. Le build 117 routes, le lint ciblé et le test ciblé passent; la suite complète repassée après les modifications réussit 232/232. Le runner Playwright affiche `ok 1` puis reste vivant (sortie PARTIAL); les shells layout1–4 et la parité native des gestes connectés restent explicitement partiels.

## Certification

Le projet n’est pas certifié « Production-ready » sur cette preuve : 29 routes restent validation-pending, 30 sont partielles, et les bloqueurs documentés incluent la revue visuelle/interactions route par route et les contrats métier absents du panier/checkout. Les sources sous `TEMPLATE/` restent intactes et aucune valeur secrète n’a été ajoutée à l’audit.
