const {Module}=require("@nestjs/common");
const {APP_GUARD}=require("@nestjs/core");
const {JwtAuthGuard}=require("./jwt-auth.guard");
const {PermissionsGuard}=require("./permissions.guard");
class SecurityModule{}
Module({providers:[
 {provide:APP_GUARD,useClass:JwtAuthGuard},
 {provide:APP_GUARD,useClass:PermissionsGuard}
]})(SecurityModule);
module.exports={SecurityModule};
