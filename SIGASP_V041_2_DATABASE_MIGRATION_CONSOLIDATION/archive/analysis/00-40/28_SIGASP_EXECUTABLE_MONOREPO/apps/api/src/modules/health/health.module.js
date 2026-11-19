const {Module,Controller,Get}=require("@nestjs/common");
class HealthController { health(){return {status:"ok",service:"sigasp-api"};} }
Get("/api/v1/health")(HealthController.prototype,"health",Object.getOwnPropertyDescriptor(HealthController.prototype,"health"));
Controller()(HealthController);
class HealthModule {}
Module({controllers:[HealthController]})(HealthModule);
module.exports={HealthModule};
