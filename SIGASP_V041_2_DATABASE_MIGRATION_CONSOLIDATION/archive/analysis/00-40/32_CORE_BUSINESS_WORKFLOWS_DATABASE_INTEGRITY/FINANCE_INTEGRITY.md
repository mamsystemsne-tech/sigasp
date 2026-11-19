# Intégrité Finance

V032 sépare :
1. opération métier
2. événement comptable
3. écriture de journal
4. lignes d'écriture

Une écriture est refusée si :
- moins de deux lignes ;
- total débit différent du total crédit.

Les comptes SYSCOHADA et les schémas de comptabilisation doivent rester
paramétrables : ils ne doivent pas être codés en dur dans le Frontend.
