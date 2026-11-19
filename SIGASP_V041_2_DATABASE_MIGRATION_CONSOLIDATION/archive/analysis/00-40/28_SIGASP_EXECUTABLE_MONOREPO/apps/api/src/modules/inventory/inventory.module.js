const {Module}=require("@nestjs/common");
const {InventoryController}=require("./inventory.controller");
class InventoryModule{}
Module({controllers:[InventoryController]})(InventoryModule);
module.exports={InventoryModule};
