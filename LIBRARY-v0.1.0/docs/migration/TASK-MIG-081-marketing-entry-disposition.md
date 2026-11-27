# MIG-081 — disposition des pages d’entrée marketing Gull

## Sources et constat

- `TEMPLATE/gull/html/src/index.html` est la version marketing ciblant Angular + Laravel + Bootstrap.
- `TEMPLATE/gull/html/src/landing.html` est la version marketing ciblant Laravel + Bootstrap.
- Les deux pages partagent une présentation du produit Gull, des aperçus et liens vers des démos externes, de la documentation et des offres d’achat. Leurs appels à l’action et contenus servent à présenter/vendre le template, pas à exécuter un parcours métier LIBRARY.

## Décision

- Aucun écran ni route applicative LIBRARY n’est créé à partir de ces pages commerciales.
- Les fichiers restent dans `TEMPLATE/` comme références intactes; aucune dépendance runtime ni lien d’achat n’est ajouté à l’application.
- L’inventaire des HTML racine garde ces deux fichiers hors des `source_reference` de la matrice applicative. Ils sont classifiés comme pages marketing hors périmètre.

## Validation

- Comparaison des deux sources : confirmé que `landing.html` est la variante Laravel, tandis que `index.html` mentionne Angular + Laravel; les deux contiennent la section démos et des liens commerciaux/documentation.
- Pas de changement runtime; aucune validation visuelle de route cible n’est applicable.

## Statut

PASS : les deux entrées ont une disposition documentée et ne sont pas confondues avec une route d’application.
