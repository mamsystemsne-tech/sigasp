exports.seed=async function(knex){
 const permissions=[
 "purchase_request:create","purchase_request:approve",
 "stock_movement:create","stock:transfer","inventory:adjust",
 "workflow:task:manage","accounting:event:create","accounting:post",
 "administration:user:manage"
 ];
 for(const code of permissions){
  await knex.withSchema("sec").table("permission").insert({code}).onConflict("code").ignore();
 }
 const roles=["ADMIN","PROCUREMENT_MANAGER","STOCK_MANAGER","ACCOUNTANT","AUDITOR"];
 for(const code of roles){
  await knex.withSchema("sec").table("role").insert({code}).onConflict("code").ignore();
 }
 const admin=await knex.withSchema("sec").table("role").where({code:"ADMIN"}).first();
 const rows=await knex.withSchema("sec").table("permission").select("*");
 for(const permission of rows){
  await knex.withSchema("sec").table("role_permission")
   .insert({role_id:admin.role_id,permission_id:permission.permission_id})
   .onConflict(["role_id","permission_id"]).ignore();
 }
};
