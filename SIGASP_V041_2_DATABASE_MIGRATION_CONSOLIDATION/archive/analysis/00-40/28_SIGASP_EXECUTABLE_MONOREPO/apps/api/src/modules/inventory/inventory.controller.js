const {Controller,Post,Body}=require("@nestjs/common");
const {InventoryEngineService}=require("./inventory-engine.service");
const {CurrentUser}=require("../../security/current-user.decorator");
const {RequirePermissions}=require("../../security/require-permissions.decorator");
class InventoryController{
 constructor(){this.engine=new InventoryEngineService();}
 move(user,body){return this.engine.move(user.sub,body);}
 reserve(user,body){return this.engine.reserve(user.sub,body);}
}
Post("/api/v1/inventory/movements")(InventoryController.prototype,"move",Object.getOwnPropertyDescriptor(InventoryController.prototype,"move"));
CurrentUser()(InventoryController.prototype,"move",0);Body()(InventoryController.prototype,"move",1);
RequirePermissions("stock_movement:create")(InventoryController.prototype,"move",Object.getOwnPropertyDescriptor(InventoryController.prototype,"move"));
Post("/api/v1/inventory/reservations")(InventoryController.prototype,"reserve",Object.getOwnPropertyDescriptor(InventoryController.prototype,"reserve"));
CurrentUser()(InventoryController.prototype,"reserve",0);Body()(InventoryController.prototype,"reserve",1);
RequirePermissions("stock_movement:create")(InventoryController.prototype,"reserve",Object.getOwnPropertyDescriptor(InventoryController.prototype,"reserve"));
Controller()(InventoryController);
module.exports={InventoryController};
