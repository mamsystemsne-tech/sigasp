const {Controller,Post,Body}=require("@nestjs/common");
const {AuthService}=require("./auth.service");
const {Public}=require("./auth-public.decorator");
class AuthController{
 constructor(){this.auth=new AuthService();}
 login(body){return this.auth.login(body.username,body.password);}
 refresh(body){return this.auth.refresh(body.refreshToken);}
}
Post("/api/v1/auth/login")(AuthController.prototype,"login",Object.getOwnPropertyDescriptor(AuthController.prototype,"login"));
Body()(AuthController.prototype,"login",0);Public()(AuthController.prototype,"login",Object.getOwnPropertyDescriptor(AuthController.prototype,"login"));
Post("/api/v1/auth/refresh")(AuthController.prototype,"refresh",Object.getOwnPropertyDescriptor(AuthController.prototype,"refresh"));
Body()(AuthController.prototype,"refresh",0);Public()(AuthController.prototype,"refresh",Object.getOwnPropertyDescriptor(AuthController.prototype,"refresh"));
Controller()(AuthController);
module.exports={AuthController};
