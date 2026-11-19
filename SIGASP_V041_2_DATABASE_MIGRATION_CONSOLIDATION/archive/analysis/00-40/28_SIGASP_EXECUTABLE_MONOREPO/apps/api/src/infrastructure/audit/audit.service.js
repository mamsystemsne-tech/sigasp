const {database}=require("../database/knex");
class AuditService{
 constructor(trx=null){this.db=trx||database;}
 async log({actorId,action,entityType,entityId,payload}){
  return this.db.withSchema("audit").table("event").insert({
   actor_id:actorId||null,action,entity_type:entityType,entity_id:entityId||null,payload:payload||{}
  });
 }
}
module.exports={AuditService};
