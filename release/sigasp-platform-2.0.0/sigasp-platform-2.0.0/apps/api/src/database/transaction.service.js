const {Inject,Injectable}=require('@nestjs/common'); const {KNEX}=require('./database.constants');
class TransactionService {
 constructor(db){this.db=db;}
 async run(work, options={}) { return this.db.transaction(async trx=>work(trx),options); }
 async runForTenant(tenantId,work,options={}) {
  if(!tenantId) throw new Error('tenantId requis pour une transaction tenant-scoped');
  return this.db.transaction(async trx=>{ await trx.raw("select set_config('app.tenant_id', ?, true)",[String(tenantId)]); return work(trx); },options);
 }
}
Inject(KNEX)(TransactionService,undefined,0); Injectable()(TransactionService); module.exports={TransactionService};
