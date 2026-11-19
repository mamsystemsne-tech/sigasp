'use strict';

const { Module } = require('@nestjs/common');
const { FinanceController } = require('./finance.controller');
const { FinanceRepository } = require('./finance.repository');
const { FinanceService } = require('./finance.service');

class FinanceModule {}
Module({
  controllers: [FinanceController],
  providers: [FinanceRepository, FinanceService],
  exports: [FinanceService],
})(FinanceModule);

module.exports = { FinanceModule };
