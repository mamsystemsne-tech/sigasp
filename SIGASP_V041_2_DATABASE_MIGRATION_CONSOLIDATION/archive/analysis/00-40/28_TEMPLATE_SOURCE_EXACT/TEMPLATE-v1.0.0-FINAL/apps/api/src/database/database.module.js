const { Global, Module } = require("@nestjs/common");
const { db } = require("./database");

class DatabaseModule {}
Global()(DatabaseModule);
Module({
  providers: [{ provide: "KNEX", useValue: db }],
  exports: ["KNEX"]
})(DatabaseModule);
module.exports = { DatabaseModule };
