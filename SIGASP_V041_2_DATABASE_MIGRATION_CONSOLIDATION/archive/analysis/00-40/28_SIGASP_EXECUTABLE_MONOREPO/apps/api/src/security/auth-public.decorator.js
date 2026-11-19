const {SetMetadata}=require("@nestjs/common");
const IS_PUBLIC="sigasp_public";
const Public=()=>SetMetadata(IS_PUBLIC,true);
module.exports={Public,IS_PUBLIC};
