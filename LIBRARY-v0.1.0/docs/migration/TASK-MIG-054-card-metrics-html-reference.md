# MIG-054 — référence HTML des cartes métriques

## Audit

`TEMPLATE/gull/html/src/card.metrics.html` est une source autonome intitulée « Card metrics ». Elle contient les familles de disponibilité serveur, trafic, usage, répartition et progression déjà représentées par `/uikits/cards-metrics`. La cible remplace les valeurs de démonstration par des états indisponibles.

## Changement

- Ajout du chemin HTML dans `source_reference` sans créer de route supplémentaire.
- Test vérifiant le titre HTML et le lien vers la route existante.
- La matrice ne change pas le statut de validation de l’écran.

## Écarts repérés pour les lots suivants

- `TEMPLATE/gull/html/src/input-groups.html` est une page distincte de `form.input.group.html`; la cible actuelle couvre les exemples de base et fichiers, mais pas encore les groupes avec cases/radios, icônes, boutons, tailles et icônes de champ. Ne pas considérer ces variantes comme migrées.
- `colors-example.html` possède un titre similaire à la référence couleurs actuelle, mais nécessite une comparaison de contenu avant de l’ajouter à la même route.
- D’autres HTML sans correspondance exacte doivent être rapprochés au contenu, pas uniquement au nom.
