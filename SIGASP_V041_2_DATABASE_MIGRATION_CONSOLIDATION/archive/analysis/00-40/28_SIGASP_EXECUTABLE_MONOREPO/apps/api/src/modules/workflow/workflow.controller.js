const {Controller,Get,Post,Body,UseGuards}=require("@nestjs/common");
const {TaskService}=require("./task.service");
const {CurrentUser}=require("../../security/current-user.decorator");
const {RequirePermissions}=require("../../security/require-permissions.decorator");
class WorkflowController{
 constructor(){this.service=new TaskService();}
 list(){return this.service.list();}
 create(user,body){return this.service.create(user.sub,body);}
}
Get("/api/v1/workflow/tasks")(WorkflowController.prototype,"list",
 Object.getOwnPropertyDescriptor(WorkflowController.prototype,"list"));
Post("/api/v1/workflow/tasks")(WorkflowController.prototype,"create",
 Object.getOwnPropertyDescriptor(WorkflowController.prototype,"create"));
CurrentUser()(WorkflowController.prototype,"create",0);
Body()(WorkflowController.prototype,"create",1);
RequirePermissions("workflow:task:manage")(WorkflowController.prototype,"create",
 Object.getOwnPropertyDescriptor(WorkflowController.prototype,"create"));
Controller()(WorkflowController);
module.exports={WorkflowController};
