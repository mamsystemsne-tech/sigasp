const {Module}=require("@nestjs/common");
const {ProcurementController}=require("./procurement.controller");
class ProcurementModule{}
Module({controllers:[ProcurementController]})(ProcurementModule);
module.exports={ProcurementModule};
