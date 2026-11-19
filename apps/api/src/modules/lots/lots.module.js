'use strict';

const { Module } = require('@nestjs/common');
const { LotsController } = require('./lots.controller');
const { LotsRepository } = require('./lots.repository');
const { LotsService } = require('./lots.service');

class LotsModule {}
Module({
  controllers: [LotsController],
  providers: [LotsRepository, LotsService],
  exports: [LotsService],
})(LotsModule);

module.exports = { LotsModule };
