const { Module } = require('@nestjs/common');
const { WorkflowModule } = require('../workflow/workflow.module');
const { ProcurementController } = require('./procurement.controller');
const { ProcurementRepository } = require('./procurement.repository');
const { ProcurementService } = require('./procurement.service');

class ProcurementModule {}
Module({
  imports: [WorkflowModule],
  controllers: [ProcurementController],
  providers: [ProcurementRepository, ProcurementService],
  exports: [ProcurementService],
})(ProcurementModule);

module.exports = { ProcurementModule };
