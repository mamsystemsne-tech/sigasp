const {HttpError}=require("../http/http-error");
function required(value,name){if(value===undefined||value===null||value==="")throw new HttpError(400,"VALIDATION_ERROR",`${name} is required`);}
function positive(value,name){if(!Number.isFinite(Number(value))||Number(value)<=0)throw new HttpError(400,"VALIDATION_ERROR",`${name} must be positive`);}
function oneOf(value,values,name){if(!values.includes(value))throw new HttpError(400,"VALIDATION_ERROR",`${name} is invalid`);}
module.exports={required,positive,oneOf};
