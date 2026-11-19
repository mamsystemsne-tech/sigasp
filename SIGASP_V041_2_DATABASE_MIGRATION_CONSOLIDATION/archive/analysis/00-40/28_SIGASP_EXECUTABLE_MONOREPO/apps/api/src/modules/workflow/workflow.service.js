const {withTransaction}=require("../../infrastructure/database/transaction");
const {AuditService}=require("../../infrastructure/audit/audit.service");

const TRANSITIONS={
 DRAFT:["SUBMITTED","CANCELLED"],
 SUBMITTED:["APPROVED","REJECTED","CANCELLED"],
 APPROVED:["CANCELLED"],
 REJECTED:[],
 CANCELLED:[]
};

class WorkflowService{
 async transitionPurchaseRequest(actorId,id,toStatus){
  return withTransaction(async trx=>{
   const row=await trx.withSchema("procurement").table("purchase_request")
    .where({purchase_request_id:id}).forUpdate().first();
   if(!row||!(TRANSITIONS[row.status]||[]).includes(toStatus)) throw new Error("Invalid workflow transition");
   const [updated]=await trx.withSchema("procurement").table("purchase_request")
    .where({purchase_request_id:id}).update({status:toStatus,workflow_status:toStatus}).returning("*");
   await new AuditService(trx).log({actorId,action:"TRANSITION",entityType:"PURCHASE_REQUEST",entityId:id,payload:{from:row.status,to:toStatus}});
   return updated;
  });
 }
}
module.exports={WorkflowService};
