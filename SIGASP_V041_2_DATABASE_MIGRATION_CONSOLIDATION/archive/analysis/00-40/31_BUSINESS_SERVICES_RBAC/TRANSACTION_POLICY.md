# Politique transactionnelle

Une transaction PostgreSQL est obligatoire lorsqu'une opération :
- modifie plusieurs agrégats ;
- crée une opération métier et un événement comptable ;
- crée une opération et plusieurs mouvements de stock ;
- effectue une transition de workflow avec effets métier.

Pattern :
database.transaction(async trx => {
  // repositories reçoivent trx
  // tout réussit ou tout est annulé
});
