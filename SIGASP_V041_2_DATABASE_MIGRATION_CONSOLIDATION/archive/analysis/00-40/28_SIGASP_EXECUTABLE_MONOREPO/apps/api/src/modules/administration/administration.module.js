const {Module}=require("@nestjs/common");
const {AdministrationController}=require("./administration.controller");
class AdministrationModule {}
Module({controllers:[AdministrationController]})(AdministrationModule);
module.exports={AdministrationModule};
