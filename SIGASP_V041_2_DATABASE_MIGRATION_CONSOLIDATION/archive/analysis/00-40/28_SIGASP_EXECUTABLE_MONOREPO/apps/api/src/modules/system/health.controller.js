const {Controller,Get}=require("@nestjs/common");
const {database}=require("../../infrastructure/database/knex");
const {Public}=require("../../security/auth-public.decorator");
class HealthController{
 async live(){return {status:"UP"};}
 async ready(){
  await database.raw("SELECT 1");
  return {status:"READY",database:"UP"};
 }
}
Get("/health/live")(HealthController.prototype,"live",Object.getOwnPropertyDescriptor(HealthController.prototype,"live"));
Public()(HealthController.prototype,"live",Object.getOwnPropertyDescriptor(HealthController.prototype,"live"));
Get("/health/ready")(HealthController.prototype,"ready",Object.getOwnPropertyDescriptor(HealthController.prototype,"ready"));
Public()(HealthController.prototype,"ready",Object.getOwnPropertyDescriptor(HealthController.prototype,"ready"));
Controller()(HealthController);
module.exports={HealthController};
