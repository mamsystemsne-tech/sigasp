const {Module}=require("@nestjs/common");
const {WorkflowController}=require("./workflow.controller");
class WorkflowModule{}
Module({controllers:[WorkflowController]})(WorkflowModule);
module.exports={WorkflowModule};
