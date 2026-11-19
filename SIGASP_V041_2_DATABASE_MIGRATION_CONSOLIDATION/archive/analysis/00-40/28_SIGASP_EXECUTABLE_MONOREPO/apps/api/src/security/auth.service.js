const bcrypt=require("bcrypt");
const {UnauthorizedException}=require("@nestjs/common");
const {UserRepository}=require("./user.repository");
const {TokenService}=require("./token.service");

class AuthService{
 constructor(){this.users=new UserRepository();this.tokens=new TokenService();}
 async login(username,password){
  if(!username||!password) throw new UnauthorizedException();
  const user=await this.users.findByUsername(username);
  if(!user||!user.active||!await bcrypt.compare(password,user.password_hash)) throw new UnauthorizedException();
  const permissions=await this.users.permissions(user.user_id);
  return {
   accessToken:this.tokens.access({sub:user.user_id,username:user.username,permissions}),
   refreshToken:await this.tokens.refresh(user.user_id),
   user:{id:user.user_id,username:user.username,permissions}
  };
 }
 async refresh(refreshToken){return this.tokens.rotate(refreshToken);}
}
module.exports={AuthService};
