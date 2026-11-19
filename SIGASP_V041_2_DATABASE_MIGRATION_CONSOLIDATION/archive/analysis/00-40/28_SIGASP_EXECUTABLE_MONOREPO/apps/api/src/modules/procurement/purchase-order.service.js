const {withTransaction}=require("../../infrastructure/database/transaction");
const {AuditService}=require("../../infrastructure/audit/audit.service");

class PurchaseOrderService{
 async createFromRequest(actorId,data){
  if(!data.orderNo||!data.supplierId||!data.requestId) throw new Error("Missing order data");
  return withTransaction(async trx=>{
   const request=await trx.withSchema("procurement").table("purchase_request")
    .where({purchase_request_id:data.requestId}).forUpdate().first();
   if(!request||request.status!=="APPROVED") throw new Error("Request must be APPROVED");
   const [order]=await trx.withSchema("procurement").table("purchase_order").insert({
    order_no:data.orderNo,supplier_id:data.supplierId,source_request_id:data.requestId,status:"ORDERED"
   }).returning("*");
   const lines=await trx.withSchema("procurement").table("purchase_request_line")
    .where({purchase_request_id:data.requestId}).select("*");
   for(const line of lines){
    await trx.withSchema("procurement").table("purchase_order_line").insert({
     purchase_order_id:order.purchase_order_id,item_id:line.item_id,
     quantity:line.quantity,unit_price:line.estimated_unit_price||0
    });
   }
   await new AuditService(trx).log({actorId,action:"CREATE_FROM_REQUEST",entityType:"PURCHASE_ORDER",entityId:order.purchase_order_id,payload:data});
   return order;
  });
 }
}
module.exports={PurchaseOrderService};
