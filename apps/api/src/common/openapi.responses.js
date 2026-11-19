'use strict';

const httpErrorResponseSchema = {
  type: 'object',
  required: ['statusCode', 'code', 'message', 'requestId', 'path', 'timestamp'],
  properties: {
    statusCode: { type: 'integer' },
    code: { type: 'string' },
    message: { type: 'string' },
    details: {
      oneOf: [
        {
          type: 'array',
          items: {
            type: 'object',
            required: ['path', 'code'],
            properties: {
              path: { type: 'array', items: { type: 'string' } },
              code: { type: 'string' },
            },
          },
        },
        {
          type: 'object',
          required: ['status', 'database'],
          properties: {
            status: { type: 'string' },
            database: { type: 'string' },
          },
        },
      ],
    },
    requestId: { type: 'string' },
    path: { type: 'string' },
    timestamp: { type: 'string', format: 'date-time' },
  },
};

module.exports = { httpErrorResponseSchema };
