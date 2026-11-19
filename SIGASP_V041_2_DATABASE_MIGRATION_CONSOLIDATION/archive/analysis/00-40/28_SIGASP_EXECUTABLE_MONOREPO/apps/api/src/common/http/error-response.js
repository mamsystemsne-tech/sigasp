function errorResponse(error){
 return {
  error:{
   code:error.code||"INTERNAL_ERROR",
   message:error.message||"Unexpected error",
   details:error.details||null
  }
 };
}
module.exports={errorResponse};
