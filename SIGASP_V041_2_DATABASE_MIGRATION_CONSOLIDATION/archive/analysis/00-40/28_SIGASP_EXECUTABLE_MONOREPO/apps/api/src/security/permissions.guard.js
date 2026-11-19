const {CanActivate,ForbiddenException}=require("@nestjs/common");
const {Reflector}=require("@nestjs/core");
const {PERMISSIONS_KEY}=require("./require-permissions.decorator");

class PermissionsGuard{
 constructor(){
  this.reflector=new Reflector();
 }
 canActivate(context){
  const required=this.reflector.getAllAndOverride(PERMISSIONS_KEY,
   [context.getHandler(),context.getClass()])||[];
  if(required.length===0) return true;
  const user=context.switchToHttp().getRequest().user;
  const actual=new Set(user?.permissions||[]);
  const allowed=required.every(permission=>actual.has(permission));
  if(!allowed) throw new ForbiddenException("Permission insuffisante");
  return true;
 }
}
module.exports={PermissionsGuard};
