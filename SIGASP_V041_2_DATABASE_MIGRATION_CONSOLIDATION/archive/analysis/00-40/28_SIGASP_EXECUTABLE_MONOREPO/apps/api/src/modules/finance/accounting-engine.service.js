const {withTransaction}=require("../../infrastructure/database/transaction");
const {AuditService}=require("../../infrastructure/audit/audit.service");

class AccountingEngineService{
 async generate(actorId,eventId,amount){
  return withTransaction(async trx=>{
   const event=await trx.withSchema("finance").table("accounting_event")
    .where({event_id:eventId}).forUpdate().first();
   if(!event||event.status!=="PENDING") throw new Error("Pending accounting event required");
   const rule=await trx.withSchema("finance").table("accounting_rule")
    .where({event_type:event.event_type,active:true}).first();
   if(!rule) throw new Error("No accounting rule");
   const journal=await trx.withSchema("finance").table("journal").where({code:rule.journal_code,active:true}).first();
   if(!journal) throw new Error("Journal not found");
   const entryNo=`AUTO-${event.event_id}`;
   const [entry]=await trx.withSchema("finance").table("journal_entry").insert({
    journal_id:journal.journal_id,entry_no:entryNo,entry_date:trx.raw("CURRENT_DATE"),
    status:"POSTED",source_event_id:event.event_id
   }).returning("*");
   await trx.withSchema("finance").table("journal_line").insert([
    {journal_entry_id:entry.journal_entry_id,account_code:rule.debit_account,debit:amount,credit:0,label:rule.label_template||event.event_type},
    {journal_entry_id:entry.journal_entry_id,account_code:rule.credit_account,debit:0,credit:amount,label:rule.label_template||event.event_type}
   ]);
   await trx.withSchema("finance").table("accounting_event").where({event_id:eventId}).update({status:"POSTED"});
   await new AuditService(trx).log({actorId,action:"GENERATE_ENTRY",entityType:"JOURNAL_ENTRY",entityId:entry.journal_entry_id,payload:{eventId,amount,ruleId:rule.rule_id}});
   return entry;
  });
 }
}
module.exports={AccountingEngineService};
