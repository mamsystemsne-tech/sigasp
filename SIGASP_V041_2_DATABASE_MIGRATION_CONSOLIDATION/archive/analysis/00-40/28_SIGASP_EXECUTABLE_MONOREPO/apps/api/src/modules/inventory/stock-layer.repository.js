const {database}=require("../../infrastructure/database/knex");
class StockLayerRepository{
 constructor(trx=null){this.db=trx||database;}
 available(itemId){return this.db.withSchema("inventory").table("stock_layer").where({item_id:itemId}).andWhere("remaining_quantity",">",0).select("*").forUpdate();}
 create(data){return this.db.withSchema("inventory").table("stock_layer").insert(data).returning("*");}
 consume(layerId,quantity){return this.db.withSchema("inventory").table("stock_layer").where({layer_id:layerId}).decrement("remaining_quantity",quantity);}
}
module.exports={StockLayerRepository};
