const crypto=require("crypto");
const {JwtService}=require("@nestjs/jwt");
const {database}=require("../infrastructure/database/knex");

class TokenService{
 constructor(){this.jwt=new JwtService({secret:process.env.JWT_SECRET});}
 access(payload){return this.jwt.sign(payload,{expiresIn:"15m"});}
 async refresh(userId){
  const raw=crypto.randomBytes(48).toString("hex");
  const hash=crypto.createHash("sha256").update(raw).digest("hex");
  await database.withSchema("sec").table("refresh_token").insert({
   user_id:userId,token_hash:hash,expires_at:new Date(Date.now()+7*86400000)
  });
  return raw;
 }
 async rotate(raw){
  const hash=crypto.createHash("sha256").update(raw).digest("hex");
  const row=await database.withSchema("sec").table("refresh_token")
   .where({token_hash:hash,revoked:false}).andWhere("expires_at",">",new Date()).first();
  if(!row) throw new Error("Invalid refresh token");
  await database.withSchema("sec").table("refresh_token").where({token_id:row.token_id}).update({revoked:true});
  const user=await database.withSchema("sec").table("app_user").where({user_id:row.user_id,active:true}).first();
  if(!user) throw new Error("User inactive");
  return {accessToken:this.access({sub:user.user_id,username:user.username,permissions:[]}),refreshToken:await this.refresh(user.user_id)};
 }
}
module.exports={TokenService};
