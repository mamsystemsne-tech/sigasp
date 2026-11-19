const {database}=require("./knex");
async function withTransaction(work){
 return database.transaction(async trx=>work(trx));
}
module.exports={withTransaction};
