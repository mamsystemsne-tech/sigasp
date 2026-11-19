const {StockMovementRepository}=require("./stock-movement.repository");
class StockMovementService{
 constructor(){this.repo=new StockMovementRepository();}
 list(){return this.repo.list();}
 create(data){
  if(Number(data.quantity)<=0) throw new Error("Quantity must be positive");
  return this.repo.create({item_id:data.itemId,movement_type:data.movementType,quantity:data.quantity});
 }
}
module.exports={StockMovementService};
