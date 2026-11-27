# MIG-082 — shell de navigation horizontale

## Correspondance

- Source : `TEMPLATE/gull/html/src/blank.horizontal-bar.html`, avec les classes `layout-horizontal-bar` et `horizontal-bar-wrap`.
- Cible : variante globale du shell dans `apps/web/components/layout/AppShell.jsx`; page de référence `/uikits/blank`.
- Cette disposition change la navigation globale, pas le contenu de la page vide. La route reste unique et les modes large, compact et horizontal sont sélectionnables.

## Implémentation

- Ajout d’un mode horizontal dans le sélecteur existant et d’une navigation par modules sous l’en-tête.
- Les groupes du menu réutilisent les routes LIBRARY existantes; les pages non migrées ne sont pas inventées.
- Les sous-menus ont des boutons avec état annoncé, liens clavier accessibles, focus visible et hauteur/scroll bornés. La barre de modules défile horizontalement sur écrans étroits.
- Le changement de disposition ne modifie pas les contrôles d’accès côté serveur.
- La source est inscrite dans `source_reference` de `/uikits/blank`; le shell s’applique globalement aux routes protégées.

## Validation

- Tests ciblés (`node --test apps/web/layout-migration.test.mjs`) : PASS, 6/6.
- Tests web complets (`npm.cmd test`) : PASS, 168/168.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 113 routes générées.
- `git diff --check` : PASS; avertissements Git limités aux conversions LF→CRLF de fichiers modifiés.
- Comparaison visuelle navigateur aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : les contrôles automatisés passent; la comparaison visuelle responsive dans un navigateur reste à faire.
