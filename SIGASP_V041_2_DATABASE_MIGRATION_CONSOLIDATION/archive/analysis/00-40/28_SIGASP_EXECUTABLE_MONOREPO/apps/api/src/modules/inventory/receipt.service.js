const {withTransaction}=require("../../infrastructure/database/transaction");
const {StockLayerRepository}=require("./stock-layer.repository");
const {AuditService}=require("../../infrastructure/audit/audit.service");

class ReceiptService{
 async receive(actorId,{itemId,quantity,unitCost,expiryDate=null,receiptLineId=null}){
  if(Number(quantity)<=0||Number(unitCost)<0) throw new Error("Invalid receipt");
  return withTransaction(async trx=>{
   const repo=new StockLayerRepository(trx);
   const [layer]=await repo.create({
    item_id:itemId,receipt_line_id:receiptLineId,initial_quantity:quantity,
    remaining_quantity:quantity,unit_cost:unitCost,expiry_date:expiryDate
   });
   await new AuditService(trx).log({actorId,action:"RECEIVE",entityType:"STOCK_LAYER",entityId:layer.layer_id,payload:{itemId,quantity,unitCost,expiryDate}});
   return layer;
  });
 }
}
module.exports={ReceiptService};
