const {SetMetadata}=require("@nestjs/common");
const PERMISSIONS_KEY="sigasp_permissions";
const RequirePermissions=(...permissions)=>SetMetadata(PERMISSIONS_KEY,permissions);
module.exports={RequirePermissions,PERMISSIONS_KEY};
