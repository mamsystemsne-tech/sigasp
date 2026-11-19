const {PurchaseRequestRepository}=require("./purchase-request.repository");
const {AuditService}=require("../../infrastructure/audit/audit.service");
const {withTransaction}=require("../../infrastructure/database/transaction");

class PurchaseRequestService{
 list(){return new PurchaseRequestRepository().list();}
 async create(actorId,data){
  if(!data.requestNo||!Array.isArray(data.lines)||data.lines.length===0) throw new Error("Request number and lines required");
  return withTransaction(async trx=>{
   const repo=new PurchaseRequestRepository(trx);
   const [request]=await repo.create({
    request_no:data.requestNo,created_by:actorId,status:"DRAFT",
    workflow_status:"DRAFT",currency:data.currency||"XOF"
   });
   for(const line of data.lines){
    if(Number(line.quantity)<=0) throw new Error("Invalid quantity");
    await repo.addLine({
     purchase_request_id:request.purchase_request_id,item_id:line.itemId,
     quantity:line.quantity,estimated_unit_price:line.estimatedUnitPrice||null
    });
   }
   await new AuditService(trx).log({
    actorId,action:"CREATE",entityType:"PURCHASE_REQUEST",
    entityId:request.purchase_request_id,payload:data
   });
   return request;
  });
 }
 async submit(actorId,id){
  return withTransaction(async trx=>{
   const repo=new PurchaseRequestRepository(trx);
   const request=await repo.find(id);
   if(!request||request.status!=="DRAFT") throw new Error("Invalid request transition");
   const [updated]=await repo.updateStatus(id,"SUBMITTED");
   await new AuditService(trx).log({actorId,action:"SUBMIT",entityType:"PURCHASE_REQUEST",entityId:id,payload:{}});
   return updated;
  });
 }
}
module.exports={PurchaseRequestService};
