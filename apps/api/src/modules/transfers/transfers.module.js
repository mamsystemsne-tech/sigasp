'use strict';

const { Module } = require('@nestjs/common');
const { StockRepository } = require('../stock/stock.repository');
const { WorkflowModule } = require('../workflow/workflow.module');
const { TransfersController } = require('./transfers.controller');
const { TransfersRepository } = require('./transfers.repository');
const { TransfersService } = require('./transfers.service');

class TransfersModule {}
Module({
  imports: [WorkflowModule],
  controllers: [TransfersController],
  providers: [TransfersRepository, StockRepository, TransfersService],
  exports: [TransfersService],
})(TransfersModule);

module.exports = { TransfersModule };
