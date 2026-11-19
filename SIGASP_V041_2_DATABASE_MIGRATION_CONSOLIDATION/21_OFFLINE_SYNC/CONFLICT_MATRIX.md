# Matrice de conflits

| Situation | Stratégie |
|---|---|
| Même commande modifiée | Version/conflit explicite |
| Double envoi | Idempotency-Key |
| Stock modifié | Revalidation serveur |
| Référence supprimée | Rejet contrôlé |
| Session expirée | Réauthentification |
