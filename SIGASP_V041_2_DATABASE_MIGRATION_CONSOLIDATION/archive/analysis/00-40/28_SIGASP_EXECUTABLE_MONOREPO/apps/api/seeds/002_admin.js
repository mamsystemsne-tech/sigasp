const bcrypt=require("bcrypt");
exports.seed=async function(knex){
 const username=process.env.SIGASP_ADMIN_USERNAME||"admin";
 const password=process.env.SIGASP_ADMIN_PASSWORD;
 if(!password) throw new Error("SIGASP_ADMIN_PASSWORD is required for admin seed");
 const password_hash=await bcrypt.hash(password,12);
 await knex.withSchema("sec").table("app_user")
  .insert({username,password_hash,active:true})
  .onConflict("username").ignore();
 const user=await knex.withSchema("sec").table("app_user").where({username}).first();
 const role=await knex.withSchema("sec").table("role").where({code:"ADMIN"}).first();
 await knex.withSchema("sec").table("user_role")
  .insert({user_id:user.user_id,role_id:role.role_id})
  .onConflict(["user_id","role_id"]).ignore();
};
