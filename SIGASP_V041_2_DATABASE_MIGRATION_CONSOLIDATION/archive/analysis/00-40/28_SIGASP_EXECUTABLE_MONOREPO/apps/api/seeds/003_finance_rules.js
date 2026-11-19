exports.seed=async function(knex){
 await knex.withSchema("finance").table("journal").insert({code:"ACH",name:"Achats",active:true}).onConflict("code").ignore();
 await knex.withSchema("finance").table("accounting_rule").insert({
  event_type:"GOODS_RECEIPT",journal_code:"ACH",
  debit_account:"STOCK_RECEIPT_ACCOUNT",credit_account:"SUPPLIER_RECEIPT_ACCOUNT",
  label_template:"Réception fournisseur",active:true
 }).onConflict("event_type").ignore();
};
