# ADR-0005 — Stockage partagé des limites HTTP

Statut : accepté.

## Contexte

Le stockage mémoire de Nest Throttler ne partage pas les compteurs entre les
réplicas et perd l'état au redémarrage. Les limites globales et les protections
de login doivent être cohérentes entre les instances API.

## Décision

Les compteurs sont persistés dans PostgreSQL, déjà requis par l'API. Une
instruction `INSERT ... ON CONFLICT` atomique applique les incréments et les
blocages sous concurrence. Les tentatives sont expirées individuellement pour
conserver une fenêtre glissante. Seules l'identité du throttler et une
empreinte SHA-256 de la clé générée par Nest sont stockées; aucune adresse IP,
identité de compte ou clé brute n'est conservée. Les lignes expirées sont
supprimées périodiquement par lots bornés.

La table est globale, sans `tenant_id`, et ne contient aucune donnée métier.
Le runtime ne reçoit que les droits nécessaires sur cette table dédiée.

## Conséquences

- Tous les réplicas doivent partager le même PostgreSQL et appliquer les
  migrations avant de servir le trafic.
- Chaque limite configurée entraîne une écriture PostgreSQL par requête; le
  débit et la latence doivent être surveillés. Si la charge le justifie, un
  magasin dédié tel que Redis pourra remplacer cette implémentation.
- Si PostgreSQL est indisponible, le throttling échoue explicitement; il ne
  retombe pas silencieusement sur des compteurs locaux incohérents.
- Les données de limite ne sont ni des journaux d'audit ni des données métier;
  leur suppression après expiration est sans impact fonctionnel.

## Retour arrière

Le code peut être remis en mémoire après déploiement coordonné de tous les
réplicas. La migration de table est forward-only en environnement partagé;
ne supprimer la table qu'après arrêt de toute version qui l'utilise et selon
la procédure de rollback de l'environnement.
