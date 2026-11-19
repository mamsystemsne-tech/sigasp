const {Inject,Injectable}=require('@nestjs/common'); const {KNEX}=require('./database.constants');
class DatabaseHealthService { constructor(db){this.db=db;} async check(){await this.db.raw('select 1');return {database:'up'};} }
Inject(KNEX)(DatabaseHealthService,undefined,0); Injectable()(DatabaseHealthService); module.exports={DatabaseHealthService};
