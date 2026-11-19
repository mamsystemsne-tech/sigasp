# Déploiement Production

Préconditions :
- secrets manager ;
- TLS ;
- PostgreSQL sauvegardé ;
- migration testée ;
- CI verte ;
- Quality Gates exécutés.

Séquence :
backup → deploy → migrate → health → smoke → monitoring.
