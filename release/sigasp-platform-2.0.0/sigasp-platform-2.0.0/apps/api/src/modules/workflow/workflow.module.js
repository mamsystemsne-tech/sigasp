'use strict';

const { Module } = require('@nestjs/common');
const { WorkflowController } = require('./workflow.controller');
const { WorkflowRepository } = require('./workflow.repository');
const { WorkflowService } = require('./workflow.service');

class WorkflowModule {}
Module({
  controllers: [WorkflowController],
  providers: [WorkflowRepository, WorkflowService],
  exports: [WorkflowService],
})(WorkflowModule);

module.exports = { WorkflowModule };
