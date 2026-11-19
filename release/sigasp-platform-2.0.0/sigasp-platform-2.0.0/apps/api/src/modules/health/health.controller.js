const { Controller, Get, Inject, ServiceUnavailableException } = require('@nestjs/common');
const { ApiOperation, ApiResponse, ApiTags } = require('@nestjs/swagger');
const { DatabaseHealthService } = require('../../database/database-health.service');
const { httpErrorResponseSchema } = require('../../common/openapi.responses');
const { PublicRoute } = require('../../common/auth-metadata');

class HealthController {
  constructor(health) {
    this.health = health;
  }

  async check() {
    try {
      const db = await this.health.check();
      return { status: 'ok', ...db, uptime: process.uptime() };
    } catch {
      throw new ServiceUnavailableException({ status: 'degraded', database: 'down' });
    }
  }
}

Inject(DatabaseHealthService)(HealthController, undefined, 0);
Controller('health')(HealthController);
ApiTags('Health')(HealthController);
Get()(HealthController.prototype, 'check', Object.getOwnPropertyDescriptor(HealthController.prototype, 'check'));
PublicRoute()(HealthController.prototype, 'check', Object.getOwnPropertyDescriptor(HealthController.prototype, 'check'));

const checkDescriptor = Object.getOwnPropertyDescriptor(HealthController.prototype, 'check');
ApiOperation({
  summary: 'Check API and database health',
  description: 'Returns basic availability without exposing database connection details.',
})(HealthController.prototype, 'check', checkDescriptor);
ApiResponse({
  status: 200,
  description: 'The API process and database are available.',
  schema: {
    type: 'object',
    required: ['status', 'database', 'uptime'],
    properties: {
      status: { type: 'string', enum: ['ok'] },
      database: { type: 'string', enum: ['up'] },
      uptime: { type: 'number', minimum: 0 },
    },
  },
})(HealthController.prototype, 'check', checkDescriptor);
ApiResponse({
  status: 503,
  description: 'The database health check failed.',
  schema: httpErrorResponseSchema,
})(HealthController.prototype, 'check', checkDescriptor);

module.exports = { HealthController };
