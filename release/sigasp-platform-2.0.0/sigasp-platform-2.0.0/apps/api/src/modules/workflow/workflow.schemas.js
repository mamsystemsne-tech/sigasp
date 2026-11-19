'use strict';

const { z } = require('zod');

const uuidSchema = z.string().uuid();
const stateSchema = z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9._-]+$/);
const codeSchema = z.string().trim().min(1).max(80)
  .regex(/^[A-Za-z0-9._-]+$/)
  .transform((value) => value.toUpperCase());
const metadataSchema = z.record(z.string(), z.unknown()).default({});

const createDefinitionSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(1).max(180),
  subjectType: codeSchema,
  initialState: stateSchema,
  transitions: z.array(z.object({
    fromState: stateSchema,
    toState: stateSchema,
    requiredPermission: z.string().trim().min(1).max(100),
    requiresDifferentActor: z.boolean().default(true),
  })).min(1).max(100),
}).superRefine((definition, context) => {
  const edges = new Set();
  let canLeaveInitialState = false;
  for (const transition of definition.transitions) {
    const edge = `${transition.fromState}\0${transition.toState}`;
    if (transition.fromState === transition.toState || edges.has(edge)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['transitions'],
        message: 'Chaque transition doit être unique et changer d’état.',
      });
    }
    if (transition.fromState === definition.initialState) canLeaveInitialState = true;
    edges.add(edge);
  }
  if (!canLeaveInitialState) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['transitions'],
      message: 'Au moins une transition doit partir de l’état initial.',
    });
  }
});

const createInstanceSchema = z.object({
  definitionId: uuidSchema,
  subjectType: codeSchema,
  subjectId: uuidSchema,
  idempotencyKey: z.string().trim().min(1).max(128),
  metadata: metadataSchema,
});

const transitionInstanceSchema = z.object({
  toState: stateSchema,
  reason: z.string().trim().min(2).max(2000),
  idempotencyKey: z.string().trim().min(1).max(128),
  metadata: metadataSchema,
});

const assignInstanceSchema = z.object({
  assigneeUserId: uuidSchema,
  reason: z.string().trim().min(2).max(2000),
  idempotencyKey: z.string().trim().min(1).max(128),
  dueAt: z.string().datetime({ offset: true }).nullable().optional(),
});

const delegateInstanceSchema = z.object({
  assigneeUserId: uuidSchema,
  reason: z.string().trim().min(2).max(2000),
  idempotencyKey: z.string().trim().min(1).max(128),
}).strict();

module.exports = {
  createDefinitionSchema,
  createInstanceSchema,
  transitionInstanceSchema,
  assignInstanceSchema,
  delegateInstanceSchema,
  uuidSchema,
};
