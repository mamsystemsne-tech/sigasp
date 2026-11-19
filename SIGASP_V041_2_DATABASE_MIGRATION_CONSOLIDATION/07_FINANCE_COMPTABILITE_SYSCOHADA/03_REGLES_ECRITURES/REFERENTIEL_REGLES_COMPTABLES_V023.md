# Référentiel de règles comptables — V023

## Principe
Un événement opérationnel n'est pas une écriture comptable.
Le moteur comptable transforme un événement validé en écriture selon une règle paramétrable.

## Matrice minimale

| Événement | Débit | Crédit | Pièce |
|---|---|---|---|
| Achat courant | Compte d'achat paramétré | Fournisseur | Facture |
| Acquisition immobilisation | Immobilisation paramétrée | Fournisseur investissement/immobilisation | Facture |
| TVA récupérable | Compte TVA récupérable | Contrepartie fournisseur | Facture |
| Retour fournisseur | Fournisseur | Compte d'achat concerné | Avoir |
| Réduction commerciale | Selon ventilation | Compte fournisseur | Avoir |
| Escompte obtenu | Selon règle financière | Selon contrepartie | Règlement |
| Régularisation stock | Compte de stock / variation selon méthode | Contrepartie paramétrée | Inventaire |

Les codes de comptes doivent être paramétrables par entité et validés par le responsable comptable.
