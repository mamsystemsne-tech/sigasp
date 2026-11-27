# P11 — Packaging et décision de Release Candidate

**Agent :** A8, sous contrôle A0.

Construis la RC depuis le commit exact approuvé et validé. Vérifie état Git propre, dépendances, build, migrations de test, exclusions de packaging et absence de secrets. Utilise le script officiel de packaging s'il est valide.

Extrais le ZIP dans un nouveau répertoire, inspecte son contenu, installe/démarre selon le mode de livraison prévu, puis exécute un smoke test. Calcule SHA-256 après construction et ne modifie plus l'artefact.

Rédige :
- version RC et commit SHA ;
- versions Node/npm ;
- date UTC ;
- liste des fichiers/manifest ;
- commandes et résultats ;
- checksum SHA-256 ;
- findings ouverts et dérogations ;
- procédure d'installation, rollback et smoke test ;
- décision `GO` ou `NO-GO`.

Un seul P0 ouvert, un P1 non dérogé, ou un contrôle obligatoire `BLOCKED/NOT_RUN` implique `NO-GO`. Les dérogations doivent être humaines, motivées, datées et limitées.
