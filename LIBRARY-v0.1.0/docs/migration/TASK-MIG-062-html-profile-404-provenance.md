# MIG-062 — provenance HTML Gull du profil et du 404

- `user.profile.html` est liée à `/pages/profile` : le titre et l’onglet Timeline concordent avec les vues de profil et leur navigation à onglets. La cible remplace les données fictives Gull par le compte authentifié ; la fidélité au contenu statique historique n’est pas recherchée.
- `not.found.html` est liée à `/others/404` : les deux pages présentent un état 404. La cible protégée par le flux public emploie une formulation française et un lien de retour à la connexion.
- Tests de provenance ciblés inclus. Ces rapprochements structurels ne remplacent pas la revue visuelle responsive.
