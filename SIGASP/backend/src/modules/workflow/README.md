# Module Workflow

Ce module implémente le moteur de workflows métier.

Structure :

- domain/
- application/
- infrastructure/
- presentation/

Fichiers principaux :

- workflow.repository.js
- workflow.service.js
- workflow.routes.js
- workflow.schemas.js
- workflow.events.js

Tables attendues :
- workflow_definitions
- workflow_steps
- workflow_transitions
- workflow_instances
- workflow_actions
- workflow_history
- workflow_assignments

États par défaut : Draft → Submitted → Reviewed → Approved → Executed → Closed
