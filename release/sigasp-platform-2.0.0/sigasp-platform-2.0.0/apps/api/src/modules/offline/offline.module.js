'use strict';

const { Module } = require('@nestjs/common');
const { FinanceModule } = require('../finance/finance.module');
const { ProcurementModule } = require('../procurement/procurement.module');
const { StockModule } = require('../stock/stock.module');
const { OfflineController } = require('./offline.controller');
const { OfflineRepository } = require('./offline.repository');
const { OfflineService } = require('./offline.service');

class OfflineModule {}
Module({
  imports: [StockModule, ProcurementModule, FinanceModule],
  controllers: [OfflineController],
  providers: [OfflineRepository, OfflineService],
  exports: [OfflineService],
})(OfflineModule);

module.exports = { OfflineModule };
