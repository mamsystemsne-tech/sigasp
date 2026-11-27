# MIG-102 - alignements RTL du shell et des groupes de champs

## Correspondance

- Sources : `TEMPLATE/gull/html/src/blank-rtl.html` et références Gull des groupes de champs.
- Cibles : shell partagé de `/uikits/blank` et sélecteurs de fichier locaux de `/forms/input-groups`.

## Changement

Le rail compact et les libellés de recherche/compte du shell suivent maintenant l’axe logique. Les bordures des préfixes et suffixes du sélecteur de fichier utilisent les bords inline correspondants, y compris en RTL. Le sélecteur reste local au navigateur et n’envoie aucun fichier.

## Validation

- Tests RTL et groupes de champs : PASS, 3/3.
- Suite web (`npm.cmd test --workspace @library/web`) : PASS, 174/174.
- Lint (`npm.cmd run lint --workspace @library/web`) : PASS.
- Build (`npm.cmd run build --workspace @library/web`) : PASS, 115 routes.
- JSON de la matrice et `git diff --check` : PASS.
- Revue visuelle/clavier dans un navigateur : indisponible dans l’environnement courant; statut `PARTIAL` jusqu’à cette revue.
