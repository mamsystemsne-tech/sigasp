const {withTransaction}=require("../../infrastructure/database/transaction");
const {AuditService}=require("../../infrastructure/audit/audit.service");
const {database}=require("../../infrastructure/database/knex");

class JournalService{
 async createEntry(actorId,data){
  if(!Array.isArray(data.lines)||data.lines.length<2) throw new Error("At least two lines required");
  const debit=data.lines.reduce((s,l)=>s+Number(l.debit||0),0);
  const credit=data.lines.reduce((s,l)=>s+Number(l.credit||0),0);
  if(Math.abs(debit-credit)>0.0001) throw new Error("Unbalanced entry");
  return withTransaction(async trx=>{
   const [entry]=await trx.withSchema("finance").table("journal_entry").insert({
    journal_id:data.journalId,entry_no:data.entryNo,entry_date:data.entryDate,
    status:"DRAFT",source_event_id:data.sourceEventId||null
   }).returning("*");
   for(const line of data.lines){
    await trx.withSchema("finance").table("journal_line").insert({
     journal_entry_id:entry.journal_entry_id,account_code:line.accountCode,
     debit:line.debit||0,credit:line.credit||0,label:line.label||null
    });
   }
   await new AuditService(trx).log({actorId,action:"CREATE",entityType:"JOURNAL_ENTRY",entityId:entry.journal_entry_id,payload:data});
   return entry;
  });
 }
}
module.exports={JournalService};
