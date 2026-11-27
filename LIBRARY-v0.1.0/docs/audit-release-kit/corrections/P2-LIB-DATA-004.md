# Décision — LIB-DATA-004 / inscription publique

- Date : 2026-11-19
- Finding : `LIB-DATA-004`
- Statut : `ACCEPTED_SCOPE`
- Décision : ADR-008
- Branche locale : `main`

## Décision retenue

La création des comptes est provisionnée par l'opérateur. L'inscription publique et l'auto-récupération du mot de passe ne font pas partie de la V1. `/register` et `/forgot-password` restent des pages d'information; aucun endpoint public d'inscription ou de reset ne doit être ajouté sans révision explicite de l'ADR.

## Conséquences et vérification

Le contrat Gull historique suggère un parcours signup, mais il n'est pas normatif pour le périmètre actuel. Le test `sessions-migration.test.mjs` vérifie l'absence de formulaire/API de mutation. La décision n'ajoute aucun privilège d'administration et reste cohérente avec ADR-006.
