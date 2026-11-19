# Machine d'état initiale

PURCHASE_REQUEST

DRAFT
  → SUBMITTED
  → APPROVED
  → REJECTED
  → CANCELLED

V032 implémente explicitement DRAFT → SUBMITTED.
Les autres transitions doivent être autorisées par un service de workflow centralisé
avec contrôle des permissions et audit.
