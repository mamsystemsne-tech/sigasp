'use strict';

const { BadRequestException } = require('@nestjs/common');

class ZodValidationPipe {
  constructor(schema) {
    if (!schema || typeof schema.safeParseAsync !== 'function') {
      throw new TypeError('ZodValidationPipe requiert un schéma Zod');
    }
    this.schema = schema;
  }

  async transform(value) {
    const result = await this.schema.safeParseAsync(value);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_FAILED',
        details: result.error.issues.map((issue) => ({
          path: issue.path.map(String),
          code: issue.code,
        })),
      });
    }
    return result.data;
  }
}

module.exports = { ZodValidationPipe };
