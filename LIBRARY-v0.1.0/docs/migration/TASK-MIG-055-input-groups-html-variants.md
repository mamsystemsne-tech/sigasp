# MIG-055 — variantes HTML des groupes de champs

## Source et cible

- HTML : `TEMPLATE/gull/html/src/input-groups.html`
- Référence HTML déjà liée : `TEMPLATE/gull/html/src/form.input.group.html`
- Cible unique : `/forms/input-groups`
- Composants cible : page serveur protégée et sélecteur de fichier local existant

## Changements

- Ajout de groupes à cases à cocher et boutons radio, avec vrais labels et choix radio regroupés.
- Ajout de variantes avec icônes Lucide, boutons illustratifs désactivés faute d’action métier, disclosure natif clavier pour le groupe avec menu, et tailles petite, standard et grande.
- Ajout d’icônes placées à l’intérieur des champs avec labels explicites.
- Référence HTML autonome ajoutée à la matrice. Aucun formulaire n’est envoyé et aucun fichier n’est téléversé.

## Contrôles

- Test ciblé : PASS 2/2.
- Suite web : PASS 152/152.
- Lint : PASS.
- Validation visuelle navigateur aux six largeurs : en attente; le lot reste PARTIAL jusqu’à cette vérification.

## Écarts

Les boutons de démonstration sont désactivés et les options du menu sont du contenu statique : aucun workflow n’est défini par Gull pour la cible métier. La parité visuelle exacte et le contrôle responsive restent à faire dans un navigateur authentifié.
