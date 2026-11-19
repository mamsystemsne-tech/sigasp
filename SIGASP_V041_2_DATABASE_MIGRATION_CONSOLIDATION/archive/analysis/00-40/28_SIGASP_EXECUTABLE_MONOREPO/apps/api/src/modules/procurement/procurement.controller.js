const {Controller,Post,Body,Param}=require("@nestjs/common");
const {PurchaseRequestService}=require("./purchase-request.service");
const {PurchaseOrderService}=require("./purchase-order.service");
const {GoodsReceiptService}=require("./goods-receipt.service");
const {WorkflowService}=require("../workflow/workflow.service");
const {CurrentUser}=require("../../security/current-user.decorator");
const {RequirePermissions}=require("../../security/require-permissions.decorator");
class ProcurementController{
 constructor(){this.requests=new PurchaseRequestService();this.orders=new PurchaseOrderService();this.receipts=new GoodsReceiptService();this.workflow=new WorkflowService();}
 create(user,body){return this.requests.create(user.sub,body);}
 submit(user,id){return this.requests.submit(user.sub,id);}
 transition(user,id,body){return this.workflow.transitionPurchaseRequest(user.sub,id,body.status);}
 order(user,body){return this.orders.createFromRequest(user.sub,body);}
 receive(user,body){return this.receipts.receive(user.sub,body);}
}
Post("/api/v1/purchase-requests")(ProcurementController.prototype,"create",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"create"));
CurrentUser()(ProcurementController.prototype,"create",0);Body()(ProcurementController.prototype,"create",1);
RequirePermissions("purchase_request:create")(ProcurementController.prototype,"create",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"create"));
Post("/api/v1/purchase-requests/:id/submit")(ProcurementController.prototype,"submit",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"submit"));
CurrentUser()(ProcurementController.prototype,"submit",0);Param("id")(ProcurementController.prototype,"submit",1);
RequirePermissions("purchase_request:create")(ProcurementController.prototype,"submit",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"submit"));
Post("/api/v1/purchase-requests/:id/transition")(ProcurementController.prototype,"transition",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"transition"));
CurrentUser()(ProcurementController.prototype,"transition",0);Param("id")(ProcurementController.prototype,"transition",1);Body()(ProcurementController.prototype,"transition",2);
RequirePermissions("purchase_request:approve")(ProcurementController.prototype,"transition",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"transition"));
Post("/api/v1/purchase-orders/from-request")(ProcurementController.prototype,"order",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"order"));
CurrentUser()(ProcurementController.prototype,"order",0);Body()(ProcurementController.prototype,"order",1);
RequirePermissions("purchase_request:approve")(ProcurementController.prototype,"order",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"order"));
Post("/api/v1/goods-receipts")(ProcurementController.prototype,"receive",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"receive"));
CurrentUser()(ProcurementController.prototype,"receive",0);Body()(ProcurementController.prototype,"receive",1);
RequirePermissions("stock_movement:create")(ProcurementController.prototype,"receive",Object.getOwnPropertyDescriptor(ProcurementController.prototype,"receive"));
Controller()(ProcurementController);
module.exports={ProcurementController};
