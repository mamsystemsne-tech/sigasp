'use strict';

const {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} = require('@nestjs/common');
const { isDeepStrictEqual } = require('node:util');
const { TransactionService } = require('../../database/transaction.service');
const { WorkflowRepository } = require('./workflow.repository');
const {
  createDefinitionSchema,
  createInstanceSchema,
  transitionInstanceSchema,
  assignInstanceSchema,
  delegateInstanceSchema,
  uuidSchema,
} = require('./workflow.schemas');

function sameInstant(left, right) {
  if (left == null || right == null) return left == null && right == null;
  return new Date(left).getTime() === new Date(right).getTime();
}

class WorkflowService {
  constructor(workflowRepository, transactionService) {
    this.workflowRepository = workflowRepository;
    this.transactionService = transactionService;
  }

  async createDefinition(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const definition = createDefinitionSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const permissions = await this.workflowRepository.findPermissions(
        definition.transitions.map((transition) => transition.requiredPermission),
        trx,
      );
      if (permissions.length !== new Set(
        definition.transitions.map((transition) => transition.requiredPermission),
      ).size) {
        throw new ConflictException({
          code: 'WORKFLOW_PERMISSION_NOT_FOUND',
          message: 'Une permission référencée par une transition est inconnue.',
        });
      }

      const created = await this.workflowRepository.createDefinition({
        ...definition,
        tenantId: tenant,
        createdBy,
      }, trx);
      if (!created) {
        throw new ConflictException({
          code: 'WORKFLOW_DEFINITION_CODE_ALREADY_EXISTS',
          message: 'Une définition utilise déjà ce code dans ce tenant.',
        });
      }
      await this.workflowRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'workflow.definition.created',
        entityId: created.id,
        metadata: { code: created.code, subjectType: created.subjectType },
      }, trx);
      return created;
    });
  }

  async listDefinitions(tenantId) {
    const tenant = uuidSchema.parse(tenantId);
    return this.transactionService.runForTenant(
      tenant,
      (trx) => this.workflowRepository.listDefinitions(tenant, trx),
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  }

  async listOverdue(tenantId) {
    const tenant = uuidSchema.parse(tenantId);
    return this.transactionService.runForTenant(
      tenant,
      (trx) => this.workflowRepository.listOverdueAssignments(tenant, trx),
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  }

  async createInstance(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const instance = createInstanceSchema.parse(payload);
    return this.transactionService.runForTenant(tenant, (trx) => (
      this.createInstanceInTransaction(tenant, createdBy, instance, trx)
    ));
  }

  async createInstanceInTransaction(tenantId, userId, payload, trx, options = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const instance = createInstanceSchema.parse(payload);
    const domainCommandRequired = (
      (instance.subjectType === 'STOCK_TRANSFER' && !options.allowStockTransfer)
      || (instance.subjectType === 'PURCHASE_REQUEST' && !options.allowPurchaseRequest)
      || (instance.subjectType === 'SUPPLIER_INVOICE' && !options.allowSupplierInvoice)
    );
    if (domainCommandRequired) {
      throw new ForbiddenException({
        code: 'WORKFLOW_SUBJECT_REQUIRES_DOMAIN_COMMAND',
        message: 'Cette approbation doit être créée avec sa commande métier.',
      });
    }
    const definition = await this.workflowRepository.findDefinition(
      tenant,
      instance.definitionId,
      trx,
    );
    if (!definition) {
      throw new NotFoundException({
        code: 'WORKFLOW_DEFINITION_NOT_FOUND',
        message: 'Définition de workflow introuvable.',
      });
    }
    if (definition.subject_type !== instance.subjectType) {
      throw new ConflictException({
        code: 'WORKFLOW_SUBJECT_TYPE_MISMATCH',
        message: 'Le type de ressource ne correspond pas à la définition.',
      });
    }

    const replay = await this.workflowRepository.findInstanceByIdempotencyKey(
      tenant,
      instance.idempotencyKey,
      trx,
    );
    if (replay) {
      return this.resolveInstanceReplay(
        await this.workflowRepository.getInstance(tenant, replay.id, trx),
        instance,
        createdBy,
      );
    }

    const existingSubject = await this.workflowRepository.findInstanceBySubject(
      tenant,
      definition.id,
      instance.subjectType,
      instance.subjectId,
      trx,
    );
    if (existingSubject) {
      throw new ConflictException({
        code: 'WORKFLOW_SUBJECT_ALREADY_ACTIVE',
        message: 'Cette ressource possède déjà une instance pour cette définition.',
      });
    }

    const created = await this.workflowRepository.createInstance({
      ...instance,
      tenantId: tenant,
      createdBy,
      initialState: definition.initial_state,
    }, trx);
    if (!created) {
      const concurrentReplay = await this.workflowRepository.findInstanceByIdempotencyKey(
        tenant,
        instance.idempotencyKey,
        trx,
      );
      if (!concurrentReplay) {
        throw new ConflictException({
          code: 'WORKFLOW_SUBJECT_ALREADY_ACTIVE',
          message: 'Cette ressource possède déjà une instance pour cette définition.',
        });
      }
      return this.resolveInstanceReplay(
        await this.workflowRepository.getInstance(tenant, concurrentReplay.id, trx),
        instance,
        createdBy,
      );
    }

    await this.workflowRepository.recordAudit({
      tenantId: tenant,
      actorUserId: createdBy,
      action: 'workflow.instance.created',
      entityId: created.id,
      metadata: {
        definitionId: definition.id,
        subjectType: instance.subjectType,
        subjectId: instance.subjectId,
        initialState: definition.initial_state,
      },
    }, trx);
    return created;
  }

  async getInstanceInTransaction(tenantId, instanceId, trx, lock = false) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(instanceId);
    const locked = await this.workflowRepository.findInstance(tenant, id, trx, lock);
    if (!locked) {
      throw new NotFoundException({
        code: 'WORKFLOW_INSTANCE_NOT_FOUND',
        message: 'Instance de workflow introuvable.',
      });
    }
    return this.workflowRepository.getInstance(tenant, id, trx);
  }

  findInstancesBySubjectInTransaction(tenantId, subjectType, subjectId, trx) {
    const tenant = uuidSchema.parse(tenantId);
    const type = createInstanceSchema.shape.subjectType.parse(subjectType);
    const subject = uuidSchema.parse(subjectId);
    return this.workflowRepository.findInstancesBySubject(tenant, type, subject, trx);
  }

  async getInstance(tenantId, instanceId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(instanceId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      return this.getInstanceInTransaction(tenant, id, trx);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async listAssignmentCandidates(tenantId, instanceId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(instanceId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const instance = await this.workflowRepository.findInstance(tenant, id, trx);
      if (!instance) {
        throw new NotFoundException({
          code: 'WORKFLOW_INSTANCE_NOT_FOUND',
          message: 'Instance de workflow introuvable.',
        });
      }
      return this.workflowRepository.listAssignmentCandidates(
        tenant, instance.definition_id, instance.state, instance.created_by, trx,
      );
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async transitionInstance(tenantId, userId, instanceId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = uuidSchema.parse(userId);
    const id = uuidSchema.parse(instanceId);
    const request = transitionInstanceSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const instance = await this.workflowRepository.findInstance(tenant, id, trx, true);
      if (!instance) {
        throw new NotFoundException({
          code: 'WORKFLOW_INSTANCE_NOT_FOUND',
          message: 'Instance de workflow introuvable.',
        });
      }

      const replay = await this.workflowRepository.findActionByIdempotencyKey(
        tenant,
        id,
        request.idempotencyKey,
        trx,
      );
      if (replay) {
        const matches = replay.actor_user_id === actorUserId
          && replay.to_state === request.toState
          && replay.reason === request.reason
          && isDeepStrictEqual(replay.metadata || {}, request.metadata);
        if (!matches) {
          throw new ConflictException({
            code: 'IDEMPOTENCY_KEY_REUSED',
            message: 'La clé d’idempotence est déjà associée à une autre transition.',
          });
        }
        return this.workflowRepository.getInstance(tenant, id, trx);
      }

      const transition = await this.workflowRepository.findTransition(
        tenant,
        instance.definition_id,
        instance.state,
        request.toState,
        trx,
      );
      if (!transition) {
        throw new ConflictException({
          code: 'WORKFLOW_TRANSITION_NOT_ALLOWED',
          message: 'La transition demandée n’est pas définie pour cet état.',
        });
      }
      if (transition.requires_different_actor && instance.created_by === actorUserId) {
        throw new ForbiddenException({
          code: 'WORKFLOW_SEPARATION_OF_DUTIES',
          message: 'Le demandeur ne peut pas approuver sa propre demande.',
        });
      }
      const hasPermission = await this.workflowRepository.userHasPermission(
        tenant,
        actorUserId,
        transition.required_permission,
        trx,
      );
      if (!hasPermission) {
        throw new ForbiddenException({
          code: 'WORKFLOW_TRANSITION_FORBIDDEN',
          message: 'Le rôle de l’utilisateur ne permet pas cette transition.',
        });
      }
      const currentAssignment = await this.workflowRepository.findCurrentAssignment(
        tenant,
        instance,
        trx,
      );
      if (currentAssignment && currentAssignment.assigneeUserId !== actorUserId) {
        throw new ForbiddenException({
          code: 'WORKFLOW_ASSIGNEE_REQUIRED',
          message: 'Seul le responsable actuel peut traiter cette étape.',
        });
      }

      const updated = await this.workflowRepository.updateInstanceState(
        tenant,
        instance,
        request.toState,
        trx,
      );
      if (!updated.length) {
        throw new ConflictException({
          code: 'WORKFLOW_STATE_CHANGED',
          message: 'L’instance a changé depuis sa lecture.',
        });
      }

      const action = await this.workflowRepository.createAction({
        tenantId: tenant,
        instanceId: id,
        definitionId: instance.definition_id,
        fromState: instance.state,
        toState: request.toState,
        actorUserId,
        idempotencyKey: request.idempotencyKey,
        reason: request.reason,
        metadata: request.metadata,
      }, trx);
      if (!action) {
        throw new Error('Transition de workflow non enregistrée après mise à jour.');
      }
      await this.workflowRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'workflow.transition.applied',
        entityId: id,
        metadata: {
          fromState: instance.state,
          toState: request.toState,
          permission: transition.required_permission,
          reason: request.reason,
        },
      }, trx);
      return this.workflowRepository.getInstance(tenant, id, trx);
    });
  }

  assignInstance(tenantId, userId, instanceId, payload) {
    return this.recordAssignment(
      tenantId,
      userId,
      instanceId,
      payload,
      'assigned',
    );
  }

  delegateInstance(tenantId, userId, instanceId, payload) {
    return this.recordAssignment(
      tenantId,
      userId,
      instanceId,
      payload,
      'delegated',
    );
  }

  async recordAssignment(tenantId, userId, instanceId, payload, eventType) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = uuidSchema.parse(userId);
    const id = uuidSchema.parse(instanceId);
    const request = eventType === 'assigned'
      ? assignInstanceSchema.parse(payload)
      : delegateInstanceSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const instance = await this.workflowRepository.findInstance(tenant, id, trx, true);
      if (!instance) {
        throw new NotFoundException({
          code: 'WORKFLOW_INSTANCE_NOT_FOUND',
          message: 'Instance de workflow introuvable.',
        });
      }

      const replay = await this.workflowRepository.findAssignmentByIdempotencyKey(
        tenant,
        id,
        request.idempotencyKey,
        trx,
      );
      if (replay) {
        this.resolveAssignmentReplay(replay, request, actorUserId, eventType);
        return this.workflowRepository.getInstance(tenant, id, trx);
      }

      const canAssign = Boolean(await this.workflowRepository.userHasPermission(
        tenant,
        actorUserId,
        'workflow:assign',
        trx,
      ));
      if (eventType === 'assigned' && !canAssign) {
        throw new ForbiddenException({
          code: 'WORKFLOW_ASSIGN_FORBIDDEN',
          message: 'Le rôle de l’utilisateur ne permet pas cette affectation.',
        });
      }
      if (eventType === 'delegated' && !await this.workflowRepository.userHasPermission(
        tenant,
        actorUserId,
        'workflow:delegate',
        trx,
      )) {
        throw new ForbiddenException({
          code: 'WORKFLOW_DELEGATE_FORBIDDEN',
          message: 'Le rôle de l’utilisateur ne permet pas cette délégation.',
        });
      }

      const current = await this.workflowRepository.findCurrentAssignment(
        tenant,
        instance,
        trx,
      );
      if (eventType === 'delegated' && !current) {
        throw new ConflictException({
          code: 'WORKFLOW_ASSIGNMENT_NOT_FOUND',
          message: 'Aucune affectation active ne peut être déléguée.',
        });
      }
      if (eventType === 'delegated'
        && current.assigneeUserId !== actorUserId
        && !canAssign) {
        throw new ForbiddenException({
          code: 'WORKFLOW_DELEGATION_NOT_ASSIGNEE',
          message: 'Seul le responsable actuel ou un gestionnaire peut déléguer.',
        });
      }
      if (current && current.assigneeUserId === request.assigneeUserId) {
        const changesDeadline = eventType === 'assigned'
          && Object.hasOwn(request, 'dueAt')
          && !sameInstant(
            current.deadlineAt,
            request.dueAt == null ? null : new Date(request.dueAt),
          );
        if (!changesDeadline) {
          throw new ConflictException({
            code: 'WORKFLOW_ASSIGNEE_UNCHANGED',
            message: 'L’utilisateur est déjà le responsable de cette étape.',
          });
        }
      }

      const deadlineSpecified = eventType === 'assigned'
        && Object.hasOwn(request, 'dueAt');
      const deadlineAt = deadlineSpecified
        ? request.dueAt == null ? null : new Date(request.dueAt)
        : current ? current.deadlineAt : null;
      const eligible = await this.workflowRepository.userCanTransitionFromState(
        tenant,
        request.assigneeUserId,
        instance.definition_id,
        instance.state,
        instance.created_by,
        trx,
      );
      if (!eligible) {
        throw new ForbiddenException({
          code: 'WORKFLOW_ASSIGNEE_CANNOT_TRANSITION',
          message: 'L’utilisateur doit être actif et autorisé à traiter cette étape.',
        });
      }

      const assignment = await this.workflowRepository.createAssignment({
        tenantId: tenant,
        instanceId: id,
        instanceVersion: instance.version,
        state: instance.state,
        assigneeUserId: request.assigneeUserId,
        actorUserId,
        eventType,
        replacesAssignmentId: current ? current.id : null,
        deadlineAt,
        deadlineSpecified,
        idempotencyKey: request.idempotencyKey,
        reason: request.reason,
      }, trx);
      if (!assignment) {
        const concurrentReplay = await this.workflowRepository.findAssignmentByIdempotencyKey(
          tenant,
          id,
          request.idempotencyKey,
          trx,
        );
        if (!concurrentReplay) {
          throw new ConflictException({
            code: 'WORKFLOW_ASSIGNMENT_CONFLICT',
            message: 'L’affectation a changé depuis sa lecture.',
          });
        }
        this.resolveAssignmentReplay(concurrentReplay, request, actorUserId, eventType);
        return this.workflowRepository.getInstance(tenant, id, trx);
      }

      await this.workflowRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: `workflow.instance.${eventType}`,
        entityId: id,
        metadata: {
          assignmentId: assignment.id,
          state: instance.state,
          instanceVersion: instance.version,
          assigneeUserId: request.assigneeUserId,
          replacesAssignmentId: assignment.replacesAssignmentId,
          deadlineAt,
          reason: request.reason,
        },
      }, trx);
      return this.workflowRepository.getInstance(tenant, id, trx);
    });
  }

  resolveAssignmentReplay(existing, request, actorUserId, eventType) {
    const deadlineSpecified = eventType === 'assigned'
      && Object.hasOwn(request, 'dueAt');
    const matches = existing.actor_user_id === actorUserId
      && existing.assignee_user_id === request.assigneeUserId
      && existing.event_type === eventType
      && existing.reason === request.reason
      && existing.deadline_specified === deadlineSpecified
      && (!deadlineSpecified || sameInstant(
        existing.deadline_at,
        request.dueAt == null ? null : new Date(request.dueAt),
      ));
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à une autre affectation.',
      });
    }
  }

  resolveInstanceReplay(existing, request, createdBy) {
    const matches = existing
      && existing.definitionId === request.definitionId
      && existing.subjectType === request.subjectType
      && existing.subjectId === request.subjectId
      && existing.createdBy === createdBy
      && isDeepStrictEqual(existing.metadata, request.metadata);
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à une autre instance.',
      });
    }
    return existing;
  }
}

Inject(WorkflowRepository)(WorkflowService, undefined, 0);
Inject(TransactionService)(WorkflowService, undefined, 1);
Injectable()(WorkflowService);

module.exports = { WorkflowService };
