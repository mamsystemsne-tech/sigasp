# RBAC

## Middleware cible
Request
→ Authentification
→ Identity
→ Roles
→ Permissions
→ Controller

## Principes
- permission explicite
- refus par défaut
- séparation des responsabilités
- audit des actions sensibles

Exemples :
purchase_request:create
purchase_request:submit
purchase_request:approve
stock:receive
stock:transfer
inventory:adjust
accounting:post
administration:user:manage
