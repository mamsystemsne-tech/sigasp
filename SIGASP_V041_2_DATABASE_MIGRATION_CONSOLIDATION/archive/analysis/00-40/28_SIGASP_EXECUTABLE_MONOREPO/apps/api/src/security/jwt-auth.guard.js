const {CanActivate,UnauthorizedException}=require("@nestjs/common");
const {JwtService}=require("@nestjs/jwt");
const {Reflector}=require("@nestjs/core");
const {IS_PUBLIC}=require("./auth-public.decorator");

class JwtAuthGuard{
 constructor(){
  this.jwt=new JwtService({secret:process.env.JWT_SECRET});
  this.reflector=new Reflector();
 }
 async canActivate(context){
  if(this.reflector.getAllAndOverride(IS_PUBLIC,[context.getHandler(),context.getClass()])) return true;
  const request=context.switchToHttp().getRequest();
  const header=request.headers.authorization||"";
  const [type,token]=header.split(" ");
  if(type!=="Bearer"||!token) throw new UnauthorizedException();
  try{request.user=this.jwt.verify(token);return true;}
  catch(_){throw new UnauthorizedException();}
 }
}
module.exports={JwtAuthGuard};
