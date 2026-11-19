const {withTransaction}=require("../../infrastructure/database/transaction");
const {StockLayerRepository}=require("./stock-layer.repository");
const {ValuationService}=require("./valuation.service");
const {AuditService}=require("../../infrastructure/audit/audit.service");

class StockService{
 async issue(actorId,{itemId,quantity,method="FIFO"}){
  if(Number(quantity)<=0) throw new Error("Invalid quantity");
  return withTransaction(async trx=>{
   const repo=new StockLayerRepository(trx);
   const layers=await repo.available(itemId);
   const result=new ValuationService().consume(layers,quantity,method);
   for(const a of result.allocations) await repo.consume(a.layerId,a.quantity);
   await new AuditService(trx).log({actorId,action:"ISSUE",entityType:"STOCK",entityId:itemId,payload:{quantity,method,allocations:result.allocations}});
   return result;
  });
 }
}
module.exports={StockService};
