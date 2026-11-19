const {database}=require("../../infrastructure/database/knex");
class PurchaseRequestRepository{
 constructor(trx=null){this.db=trx||database;}
 list(){return this.db.withSchema("procurement").table("purchase_request").select("*");}
 find(id){return this.db.withSchema("procurement").table("purchase_request").where({purchase_request_id:id}).first();}
 create(data){return this.db.withSchema("procurement").table("purchase_request").insert(data).returning("*");}
 addLine(data){return this.db.withSchema("procurement").table("purchase_request_line").insert(data).returning("*");}
 updateStatus(id,status){return this.db.withSchema("procurement").table("purchase_request").where({purchase_request_id:id}).update({status,workflow_status:status}).returning("*");}
}
module.exports={PurchaseRequestRepository};
