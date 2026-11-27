# P09 — Corrections P1 approuvées

**Agent :** A6  
**Entrée :** plan P06 mis à jour après validation P0.

Corrige uniquement les P1 approuvés, en lots isolés. Applique le même protocole que P07 : reproduction, plan, approbation si nécessaire, test, patch minimal, régression, diff et rollback.

Priorise les parcours métier critiques et les écarts de migration dont le périmètre produit a été confirmé. Ne crée pas de fonctionnalité produit non spécifiée. Pour les sujets ambigus (ex. récupération de mot de passe, Todo local vs serveur), demande une décision produit au lieu d'inventer le comportement attendu.

**Livrable :** patchs/commits et rapports de correction par ID, statut `FIXED_PENDING_VERIFICATION`.
