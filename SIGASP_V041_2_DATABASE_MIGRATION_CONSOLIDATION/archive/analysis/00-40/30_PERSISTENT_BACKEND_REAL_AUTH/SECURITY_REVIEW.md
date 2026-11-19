# Revue sécurité V030

## Implémenté
- bcrypt pour vérification de mot de passe
- JWT
- utilisateur actif/inactif
- permissions stockées en base
- audit de création de demande
- secrets via variables d'environnement

## À durcir avant production
- JWT rotation/refresh
- rate limiting login
- CSRF selon architecture
- stockage sécurisé du token côté Web
- validation DTO
- Auth Guard NestJS complet
- Permissions Guard complet
- journalisation des échecs
- politique mot de passe
- gestion révocation
