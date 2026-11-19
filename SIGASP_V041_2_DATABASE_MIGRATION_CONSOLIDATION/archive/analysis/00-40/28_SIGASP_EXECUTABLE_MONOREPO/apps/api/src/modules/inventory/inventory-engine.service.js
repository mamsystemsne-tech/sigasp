const {withTransaction}=require("../../infrastructure/database/transaction");
const {ValuationService}=require("./valuation.service");
const {AuditService}=require("../../infrastructure/audit/audit.service");

class InventoryEngineService{
 async move(actorId,data){
  if(!["IN","OUT","TRANSFER","ADJUSTMENT"].includes(data.type)) throw new Error("Invalid movement type");
  if(Number(data.quantity)<=0) throw new Error("Invalid quantity");
  return withTransaction(async trx=>{
   let valuation={allocations:[],method:data.method||"FIFO"};
   if(data.type==="OUT"||data.type==="TRANSFER"){
    const layers=await trx.withSchema("inventory").table("stock_layer")
     .where({item_id:data.itemId}).andWhere("remaining_quantity",">",0).select("*").forUpdate();
    valuation=new ValuationService().consume(layers,data.quantity,data.method||"FIFO");
    for(const a of valuation.allocations){
     await trx.withSchema("inventory").table("stock_layer").where({layer_id:a.layerId})
      .decrement("remaining_quantity",a.quantity);
    }
   }
   const [movement]=await trx.withSchema("inventory").table("movement").insert({
    movement_no:data.movementNo,movement_type:data.type,item_id:data.itemId,
    from_location_id:data.fromLocationId||null,to_location_id:data.toLocationId||null,
    quantity:data.quantity,unit_cost:data.unitCost||null,valuation_method:valuation.method,
    source_id:data.sourceId||null
   }).returning("*");
   await new AuditService(trx).log({actorId,action:data.type,entityType:"INVENTORY_MOVEMENT",entityId:movement.movement_id,payload:{...data,valuation}});
   return {movement,valuation};
  });
 }
 async reserve(actorId,data){
  return withTransaction(async trx=>{
   const [reservation]=await trx.withSchema("inventory").table("stock_reservation").insert({
    item_id:data.itemId,location_id:data.locationId||null,quantity:data.quantity,
    reference_type:data.referenceType||null,reference_id:data.referenceId||null,status:"ACTIVE"
   }).returning("*");
   await new AuditService(trx).log({actorId,action:"RESERVE",entityType:"STOCK_RESERVATION",entityId:reservation.reservation_id,payload:data});
   return reservation;
  });
 }
}
module.exports={InventoryEngineService};
