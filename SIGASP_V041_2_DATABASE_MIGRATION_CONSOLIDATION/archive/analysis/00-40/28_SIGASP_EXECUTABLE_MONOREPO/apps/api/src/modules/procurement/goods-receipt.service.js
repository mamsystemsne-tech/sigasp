const {withTransaction}=require("../../infrastructure/database/transaction");
const {AuditService}=require("../../infrastructure/audit/audit.service");

class GoodsReceiptService{
 async receive(actorId,data){
  if(!data.receiptNo||!data.orderId||!Array.isArray(data.lines)||!data.lines.length) throw new Error("Invalid receipt");
  return withTransaction(async trx=>{
   const order=await trx.withSchema("procurement").table("purchase_order")
    .where({purchase_order_id:data.orderId}).forUpdate().first();
   if(!order||order.status!=="ORDERED") throw new Error("Order unavailable");
   const [receipt]=await trx.withSchema("procurement").table("goods_receipt").insert({
    receipt_no:data.receiptNo,purchase_order_id:data.orderId,status:"RECEIVED",received_at:trx.fn.now()
   }).returning("*");
   for(const line of data.lines){
    const [receiptLine]=await trx.withSchema("procurement").table("goods_receipt_line").insert({
     receipt_id:receipt.receipt_id,item_id:line.itemId,quantity:line.quantity,unit_cost:line.unitCost
    }).returning("*");
    await trx.withSchema("inventory").table("stock_layer").insert({
     item_id:line.itemId,receipt_line_id:receiptLine.receipt_line_id,
     initial_quantity:line.quantity,remaining_quantity:line.quantity,
     unit_cost:line.unitCost,expiry_date:line.expiryDate||null
    });
   }
   await trx.withSchema("procurement").table("purchase_order").where({purchase_order_id:data.orderId}).update({status:"RECEIVED"});
   await new AuditService(trx).log({actorId,action:"RECEIVE",entityType:"GOODS_RECEIPT",entityId:receipt.receipt_id,payload:data});
   return receipt;
  });
 }
}
module.exports={GoodsReceiptService};
