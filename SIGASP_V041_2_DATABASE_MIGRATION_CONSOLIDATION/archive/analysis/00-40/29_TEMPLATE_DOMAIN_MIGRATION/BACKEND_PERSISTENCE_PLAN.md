# Plan de persistance NestJS / Knex

## Règle
Les contrôleurs V029 restent une couche de transition.
Les collections mémoire ne constituent pas la persistance finale.

## Cible
Controller
→ Application Service
→ Repository
→ Knex
→ PostgreSQL

## Tables prioritaires
- sec.app_user
- sec.role
- sec.permission
- org.entity
- ref.item
- procurement.purchase_request
- procurement.purchase_request_line
- procurement.supplier
- inventory.stock_movement
- workflow.task
- finance.accounting_event
- finance.journal_entry
- finance.journal_line
