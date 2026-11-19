const {database}=require("../../infrastructure/database/knex");
class AccountingEventRepository{
 list(){return database.withSchema("finance").table("accounting_event").select("*");}
 create(data){return database.withSchema("finance").table("accounting_event").insert(data).returning("*");}
}
module.exports={AccountingEventRepository};
