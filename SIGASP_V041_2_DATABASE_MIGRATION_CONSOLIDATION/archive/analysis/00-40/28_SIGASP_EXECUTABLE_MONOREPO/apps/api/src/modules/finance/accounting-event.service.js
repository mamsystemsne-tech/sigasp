const {AccountingEventRepository}=require("./accounting-event.repository");
const {AuditService}=require("../../infrastructure/audit/audit.service");
class AccountingEventService{
 constructor(){this.repo=new AccountingEventRepository();this.audit=new AuditService();}
 list(){return this.repo.list();}
 async create(actorId,data){
  const [event]=await this.repo.create({
   event_type:data.eventType,source_type:data.sourceType,source_id:data.sourceId,
   status:"PENDING",payload:data.payload||{}
  });
  await this.audit.log({actorId,action:"CREATE",entityType:"ACCOUNTING_EVENT",
   entityId:event.event_id,payload:data});
  return event;
 }
}
module.exports={AccountingEventService};
