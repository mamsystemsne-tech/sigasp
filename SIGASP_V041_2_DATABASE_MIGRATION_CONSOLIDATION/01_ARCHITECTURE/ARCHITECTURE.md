# Architecture SIGASP

## Vue logique

Utilisateur
→ Web Next.js / Desktop Electron / Mobile
→ API
→ Modules métier
→ PostgreSQL

## Modules
- Identity & Access
- Workflow
- Procurement
- Inventory
- Finance & Accounting
- Reference Data
- Audit

## Flux principal
Purchase Request
→ SUBMITTED
→ APPROVED
→ Purchase Order
→ Goods Receipt
→ Stock Layer / Movement
→ Accounting Event
→ Journal Entry

## Principes
- API-first
- transactions pour mutations multi-étapes
- RBAC
- auditabilité
- séparation UI / métier / persistance
- règles comptables paramétrables
