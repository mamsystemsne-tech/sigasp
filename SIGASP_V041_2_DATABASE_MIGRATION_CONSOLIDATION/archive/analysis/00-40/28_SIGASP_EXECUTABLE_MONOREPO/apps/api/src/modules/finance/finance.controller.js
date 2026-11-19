const {Controller,Post,Body}=require("@nestjs/common");
const {AccountingEngineService}=require("./accounting-engine.service");
const {CurrentUser}=require("../../security/current-user.decorator");
const {RequirePermissions}=require("../../security/require-permissions.decorator");
class FinanceController{
 constructor(){this.engine=new AccountingEngineService();}
 generate(user,body){return this.engine.generate(user.sub,body.eventId,body.amount);}
}
Post("/api/v1/accounting/generate-entry")(FinanceController.prototype,"generate",Object.getOwnPropertyDescriptor(FinanceController.prototype,"generate"));
CurrentUser()(FinanceController.prototype,"generate",0);Body()(FinanceController.prototype,"generate",1);
RequirePermissions("accounting:post")(FinanceController.prototype,"generate",Object.getOwnPropertyDescriptor(FinanceController.prototype,"generate"));
Controller()(FinanceController);
module.exports={FinanceController};
