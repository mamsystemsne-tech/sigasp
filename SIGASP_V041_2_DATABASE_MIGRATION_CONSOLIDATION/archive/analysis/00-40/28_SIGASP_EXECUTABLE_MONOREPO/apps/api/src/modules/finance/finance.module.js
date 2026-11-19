const {Module}=require("@nestjs/common");
const {FinanceController}=require("./finance.controller");
class FinanceModule{}
Module({controllers:[FinanceController]})(FinanceModule);
module.exports={FinanceModule};
