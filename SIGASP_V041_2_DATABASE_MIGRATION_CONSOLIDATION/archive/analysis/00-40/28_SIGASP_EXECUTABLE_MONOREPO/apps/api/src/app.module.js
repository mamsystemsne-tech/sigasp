const {Module}=require("@nestjs/common");
const {HealthModule}=require("./modules/health/health.module");
const {ProcurementModule}=require("./modules/procurement/procurement.module");
const {InventoryModule}=require("./modules/inventory/inventory.module");
const {WorkflowModule}=require("./modules/workflow/workflow.module");
const {FinanceModule}=require("./modules/finance/finance.module");
const {AdministrationModule}=require("./modules/administration/administration.module");
const {AuthController}=require("./security/auth.controller");
class AppModule{}
Module({imports:[HealthModule,ProcurementModule,InventoryModule,WorkflowModule,FinanceModule,AdministrationModule],
controllers:[AuthController]})(AppModule);
module.exports={AppModule};
