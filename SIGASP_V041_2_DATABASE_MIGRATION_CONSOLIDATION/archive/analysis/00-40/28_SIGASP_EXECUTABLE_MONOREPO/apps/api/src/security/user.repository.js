const {database}=require("../infrastructure/database/knex");
class UserRepository{
 findByUsername(username){return database.withSchema("sec").table("app_user").where({username}).first();}
 findById(userId){return database.withSchema("sec").table("app_user").where({user_id:userId}).first();}
 async permissions(userId){
  return database("sec.app_user as u")
   .join("sec.user_role as ur","ur.user_id","u.user_id")
   .join("sec.role_permission as rp","rp.role_id","ur.role_id")
   .join("sec.permission as p","p.permission_id","rp.permission_id")
   .where("u.user_id",userId).pluck("p.code");
 }
}
module.exports={UserRepository};
