# MIG-069 — seconde source HTML du calendrier

- Source complémentaire : `TEMPLATE/gull/html/src/calendar-two.html`.
- Cible existante : `/calendar`, calendrier persistant propriété de l’utilisateur connecté.
- La page Gull expose les mêmes quatre modèles d’événements glissables et un formulaire de création. La cible conserve ces modèles comme options statiques et fournit création/édition/persistance sécurisées.
- Le test calendrier vérifie le titre, les quatre modèles et la provenance de route. Test ciblé 5/5 et lint PASS.
- Cette variante FullCalendar n’a pas encore fait l’objet d’une comparaison visuelle navigateur ; la route est en statut de validation visuelle pendante.
