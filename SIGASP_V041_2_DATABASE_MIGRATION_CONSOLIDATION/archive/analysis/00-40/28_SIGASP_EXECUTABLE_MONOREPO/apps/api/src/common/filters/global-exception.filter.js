const {Catch}=require("@nestjs/common");
const {errorResponse}=require("../http/error-response");
class GlobalExceptionFilter{
 catch(exception,host){
  const res=host.switchToHttp().getResponse();
  const status=exception.status||500;
  res.status(status).json(errorResponse(exception));
 }
}
Catch()(GlobalExceptionFilter);
module.exports={GlobalExceptionFilter};
