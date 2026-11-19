const { Module } = require('@nestjs/common');
const { StockService } = require('./stock.service');
const { StockRepository } = require('./stock.repository');
const { StockController } = require('./stock.controller');

class StockModule {}
Module({
  controllers: [StockController],
  providers: [StockRepository, StockService],
  exports: [StockService],
})(StockModule);

module.exports = { StockModule };
