class LoggerService{
 info(event,data={}){console.log(JSON.stringify({level:"INFO",event,...data,at:new Date().toISOString()}));}
 error(event,data={}){console.error(JSON.stringify({level:"ERROR",event,...data,at:new Date().toISOString()}));}
}
module.exports={LoggerService};
