const {database}=require("../../infrastructure/database/knex");
class TaskRepository{
 list(){return database.withSchema("workflow").table("task").select("*");}
 create(data){return database.withSchema("workflow").table("task").insert(data).returning("*");}
}
module.exports={TaskRepository};
