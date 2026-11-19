const {database}=require("../../infrastructure/database/knex");
class StockMovementRepository{
 create(data){return database.withSchema("inventory").table("stock_movement").insert(data).returning("*");}
 list(){return database.withSchema("inventory").table("stock_movement").select("*");}
}
module.exports={StockMovementRepository};
