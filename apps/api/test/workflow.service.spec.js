const { WorkflowService } = require('../src/modules/workflow/workflow.service');

const tenantId = 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b';
const requesterId = '86d070dd-9122-4e51-9582-cd3ec81a4de2';
const approverId = 'b1b8c5c6-a8f7-4e43-a9ee-8c8a44852e81';
const delegateId = '97fc4bc2-408c-44c8-bbaa-98d10cb8544a';
const definitionId = '8a395acc-34f5-4db4-b37c-0231f3a5aadc';
const subjectId = '639e3898-0aab-461c-b9e3-1ad36c348489';
const instanceId = 'c4abf31c-113e-44ad-8456-1f91c07589c9';
const transition = {
  fromState: 'pending',
  toState: 'approved',
  requiredPermission: 'workflow:approve',
  requiresDifferentActor: true,
};

function createService(overrides = {}) {
  const workflowRepository = {
    findPermissions: vi.fn().mockResolvedValue([{ code: 'workflow:approve' }]),
    createDefinition: vi.fn(),
    findDefinition: vi.fn(),
    listDefinitions: vi.fn(),
    findInstanceByIdempotencyKey: vi.fn().mockResolvedValue(null),
    findInstanceBySubject: vi.fn().mockResolvedValue(null),
    findInstance: vi.fn(),
    createInstance: vi.fn(),
    getInstance: vi.fn(),
    findTransition: vi.fn(),
    findActionByIdempotencyKey: vi.fn().mockResolvedValue(null),
    findAssignmentByIdempotencyKey: vi.fn().mockResolvedValue(null),
    findCurrentAssignment: vi.fn().mockResolvedValue(null),
    listOverdueAssignments: vi.fn().mockResolvedValue([]),
    userCanTransitionFromState: vi.fn().mockResolvedValue({
      required_permission: 'workflow:approve',
    }),
    createAssignment: vi.fn().mockResolvedValue({
      id: 'assignment-1',
      replacesAssignmentId: null,
    }),
    userHasPermission: vi.fn().mockResolvedValue({ permission_code: 'workflow:approve' }),
    updateInstanceState: vi.fn().mockResolvedValue([{ id: instanceId }]),
    createAction: vi.fn().mockResolvedValue({ id: 'action-1' }),
    recordAudit: vi.fn(),
    ...overrides.workflowRepository,
  };
  const transactionService = {
    runForTenant: vi.fn(async (_tenantId, work) => work({})),
    ...overrides.transactionService,
  };
  return {
    service: new WorkflowService(workflowRepository, transactionService),
    workflowRepository,
    transactionService,
  };
}

describe('WorkflowService', () => {
  it('creates a tenant-local immutable definition and records its audit', async () => {
    const definition = { id: definitionId, code: 'TRANSFER', transitions: [transition] };
    const { service, workflowRepository } = createService({
      workflowRepository: {
        createDefinition: vi.fn().mockResolvedValue(definition),
      },
    });

    await expect(service.createDefinition(tenantId, requesterId, {
      code: 'transfer',
      name: 'Approbation facture',
      subjectType: 'invoice',
      initialState: 'pending',
      transitions: [{
        ...transition,
        requiresDifferentActor: true,
      }],
    })).resolves.toBe(definition);
    expect(workflowRepository.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'workflow.definition.created',
        entityId: definitionId,
      }),
      {},
    );
  });

  it('starts instances idempotently and validates the subject type', async () => {
    const instance = {
      id: instanceId,
      definitionId,
      subjectType: 'INVOICE',
      subjectId,
      state: 'pending',
      createdBy: requesterId,
      metadata: {},
    };
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findDefinition: vi.fn().mockResolvedValue({
          id: definitionId,
          subject_type: 'INVOICE',
          initial_state: 'pending',
        }),
        createInstance: vi.fn().mockResolvedValue(instance),
      },
    });
    const payload = {
      definitionId,
      subjectType: 'invoice',
      subjectId,
      idempotencyKey: 'start-1',
    };

    await expect(service.createInstance(tenantId, requesterId, payload)).resolves.toBe(instance);
    await expect(service.createInstance(tenantId, requesterId, {
      ...payload,
      subjectType: 'receipt',
    })).rejects.toMatchObject({ response: { code: 'WORKFLOW_SUBJECT_TYPE_MISMATCH' } });
    expect(workflowRepository.createInstance).toHaveBeenCalledTimes(1);
  });

  it('requires domain commands to create protected business approval instances', async () => {
    const { service, workflowRepository } = createService();
    for (const [subjectType, idempotencyKey] of [
      ['stock_transfer', 'transfer-instance-1'],
      ['purchase_request', 'request-instance-1'],
      ['SUPPLIER_INVOICE', 'invoice-instance-1'],
    ]) {
      await expect(service.createInstance(tenantId, requesterId, {
        definitionId,
        subjectType,
        subjectId,
        idempotencyKey,
      })).rejects.toMatchObject({
        response: { code: 'WORKFLOW_SUBJECT_REQUIRES_DOMAIN_COMMAND' },
      });
    }
    expect(workflowRepository.findDefinition).not.toHaveBeenCalled();
  });

  it('enforces transition permission and separation of duties before changing state', async () => {
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findTransition: vi.fn().mockResolvedValue({
          required_permission: 'workflow:approve',
          requires_different_actor: true,
        }),
      },
    });
    const payload = {
      toState: 'approved',
      reason: 'Contrôle effectué',
      idempotencyKey: 'approve-1',
    };

    await expect(service.transitionInstance(tenantId, requesterId, instanceId, payload))
      .rejects.toMatchObject({ response: { code: 'WORKFLOW_SEPARATION_OF_DUTIES' } });
    workflowRepository.userHasPermission.mockResolvedValue(null);
    await expect(service.transitionInstance(tenantId, approverId, instanceId, payload))
      .rejects.toMatchObject({ response: { code: 'WORKFLOW_TRANSITION_FORBIDDEN' } });
    expect(workflowRepository.updateInstanceState).not.toHaveBeenCalled();
  });

  it('applies an authorized transition and records immutable action plus audit', async () => {
    const instance = { id: instanceId, state: 'approved' };
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findTransition: vi.fn().mockResolvedValue({
          required_permission: 'workflow:approve',
          requires_different_actor: true,
        }),
        getInstance: vi.fn().mockResolvedValue(instance),
      },
    });

    await expect(service.transitionInstance(tenantId, approverId, instanceId, {
      toState: 'approved',
      reason: 'Approbation contrôlée',
      idempotencyKey: 'approve-2',
    })).resolves.toBe(instance);
    expect(workflowRepository.updateInstanceState).toHaveBeenCalledWith(
      tenantId,
      expect.objectContaining({ state: 'pending' }),
      'approved',
      {},
    );
    expect(workflowRepository.createAction).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: approverId,
        fromState: 'pending',
        toState: 'approved',
      }),
      {},
    );
    expect(workflowRepository.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'workflow.transition.applied' }),
      {},
    );
  });

  it('requires the current assignee to transition an assigned workflow step', async () => {
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findTransition: vi.fn().mockResolvedValue({
          required_permission: 'workflow:approve',
          requires_different_actor: true,
        }),
        findCurrentAssignment: vi.fn().mockResolvedValue({
          assigneeUserId: delegateId,
        }),
      },
    });

    await expect(service.transitionInstance(tenantId, approverId, instanceId, {
      toState: 'approved',
      reason: 'Traitement autorisé par le rôle, mais pas par affectation',
      idempotencyKey: 'assigned-step-1',
    })).rejects.toMatchObject({
      response: { code: 'WORKFLOW_ASSIGNEE_REQUIRED' },
    });
    expect(workflowRepository.updateInstanceState).not.toHaveBeenCalled();
  });

  it('allows the current assignee to delegate and records the assignment audit', async () => {
    const result = { id: instanceId, state: 'pending' };
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findCurrentAssignment: vi.fn().mockResolvedValue({
          id: 'assignment-1',
          assigneeUserId: approverId,
          deadlineAt: new Date('2026-11-18T12:00:00.000Z'),
        }),
        userHasPermission: vi.fn(async (_tenant, _user, permission) => (
          permission === 'workflow:delegate' ? { permission_code: permission } : null
        )),
        getInstance: vi.fn().mockResolvedValue(result),
      },
    });

    await expect(service.delegateInstance(tenantId, approverId, instanceId, {
      assigneeUserId: delegateId,
      reason: 'Délégation temporaire de cette étape',
      idempotencyKey: 'delegate-1',
    })).resolves.toBe(result);
    expect(workflowRepository.createAssignment).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'delegated',
        assigneeUserId: delegateId,
        replacesAssignmentId: 'assignment-1',
        deadlineAt: new Date('2026-11-18T12:00:00.000Z'),
        deadlineSpecified: false,
        instanceVersion: 1,
        state: 'pending',
      }),
      {},
    );
    expect(workflowRepository.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'workflow.instance.delegated' }),
      {},
    );
  });

  it('rejects an assignee without permission on any outgoing transition', async () => {
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        userCanTransitionFromState: vi.fn().mockResolvedValue(null),
      },
    });

    await expect(service.assignInstance(tenantId, approverId, instanceId, {
      assigneeUserId: delegateId,
      reason: 'Tentative vers un utilisateur non autorisé',
      idempotencyKey: 'assign-ineligible-user',
    })).rejects.toMatchObject({
      response: { code: 'WORKFLOW_ASSIGNEE_CANNOT_TRANSITION' },
    });
    expect(workflowRepository.createAssignment).not.toHaveBeenCalled();
  });

  it('rejects delegation by a user who is neither assignee nor manager', async () => {
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findCurrentAssignment: vi.fn().mockResolvedValue({
          id: 'assignment-1',
          assigneeUserId: delegateId,
        }),
        userHasPermission: vi.fn(async (_tenant, _user, permission) => (
          permission === 'workflow:delegate' ? { permission_code: permission } : null
        )),
      },
    });

    await expect(service.delegateInstance(tenantId, approverId, instanceId, {
      assigneeUserId: requesterId,
      reason: 'Tentative par un tiers',
      idempotencyKey: 'delegate-by-third-party',
    })).rejects.toMatchObject({
      response: { code: 'WORKFLOW_DELEGATION_NOT_ASSIGNEE' },
    });
    expect(workflowRepository.createAssignment).not.toHaveBeenCalled();
  });

  it('allows a manager to change the deadline of the current assignee', async () => {
    const dueAt = '2026-11-18T12:00:00.000Z';
    const result = { id: instanceId, state: 'pending' };
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findCurrentAssignment: vi.fn().mockResolvedValue({
          id: 'assignment-1',
          assigneeUserId: delegateId,
          deadlineAt: new Date('2026-11-18T11:00:00.000Z'),
        }),
        getInstance: vi.fn().mockResolvedValue(result),
      },
    });

    await expect(service.assignInstance(tenantId, approverId, instanceId, {
      assigneeUserId: delegateId,
      reason: 'Ajustement motivé de l’échéance',
      idempotencyKey: 'adjust-deadline-1',
      dueAt,
    })).resolves.toBe(result);
    expect(workflowRepository.createAssignment).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'assigned',
        assigneeUserId: delegateId,
        replacesAssignmentId: 'assignment-1',
        deadlineAt: new Date(dueAt),
        deadlineSpecified: true,
      }),
      {},
    );
  });

  it('preserves the current deadline when a reassignment omits dueAt', async () => {
    const deadlineAt = new Date('2026-11-18T12:00:00.000Z');
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findCurrentAssignment: vi.fn().mockResolvedValue({
          id: 'assignment-1',
          assigneeUserId: delegateId,
          deadlineAt,
        }),
      },
    });

    await service.assignInstance(tenantId, approverId, instanceId, {
      assigneeUserId: requesterId,
      reason: 'Réaffectation sans changement de délai',
      idempotencyKey: 'preserve-deadline-1',
    });

    expect(workflowRepository.createAssignment).toHaveBeenCalledWith(
      expect.objectContaining({
        deadlineAt,
        deadlineSpecified: false,
        replacesAssignmentId: 'assignment-1',
      }),
      {},
    );
  });

  it('clears the current deadline when dueAt is explicitly null', async () => {
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findCurrentAssignment: vi.fn().mockResolvedValue({
          id: 'assignment-1',
          assigneeUserId: delegateId,
          deadlineAt: new Date('2026-11-18T12:00:00.000Z'),
        }),
      },
    });

    await service.assignInstance(tenantId, approverId, instanceId, {
      assigneeUserId: requesterId,
      reason: 'Suppression motivée de l’échéance',
      idempotencyKey: 'clear-deadline-1',
      dueAt: null,
    });

    expect(workflowRepository.createAssignment).toHaveBeenCalledWith(
      expect.objectContaining({
        deadlineAt: null,
        deadlineSpecified: true,
        replacesAssignmentId: 'assignment-1',
      }),
      {},
    );
  });

  it('lists overdue assignments through a tenant-local read-only snapshot', async () => {
    const overdue = [{ instanceId, dueAt: new Date('2026-11-16T00:00:00.000Z') }];
    const { service, workflowRepository, transactionService } = createService({
      workflowRepository: {
        listOverdueAssignments: vi.fn().mockResolvedValue(overdue),
      },
    });

    await expect(service.listOverdue(tenantId)).resolves.toBe(overdue);
    expect(workflowRepository.listOverdueAssignments).toHaveBeenCalledWith(tenantId, {});
    expect(transactionService.runForTenant).toHaveBeenCalledWith(
      tenantId,
      expect.any(Function),
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  });

  it('lists assignment candidates from the tenant instance state in a read-only tenant transaction', async () => {
    const candidates = [{ id: delegateId, displayName: 'Delegate', email: 'delegate@example.test' }];
    const { service, workflowRepository, transactionService } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          created_by: requesterId,
        }),
        listAssignmentCandidates: vi.fn().mockResolvedValue(candidates),
      },
    });

    await expect(service.listAssignmentCandidates(tenantId, instanceId)).resolves.toBe(candidates);
    expect(workflowRepository.listAssignmentCandidates).toHaveBeenCalledWith(
      tenantId, definitionId, 'pending', requesterId, {},
    );
    expect(transactionService.runForTenant).toHaveBeenCalledWith(
      tenantId,
      expect.any(Function),
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  });

  it('rejects reusing an assignment key with a different deadline', async () => {
    const { service, workflowRepository } = createService({
      workflowRepository: {
        findInstance: vi.fn().mockResolvedValue({
          id: instanceId,
          definition_id: definitionId,
          state: 'pending',
          version: 1,
          created_by: requesterId,
        }),
        findAssignmentByIdempotencyKey: vi.fn().mockResolvedValue({
          actor_user_id: approverId,
          assignee_user_id: delegateId,
          event_type: 'assigned',
          reason: 'Même affectation',
          deadline_specified: true,
          deadline_at: new Date('2026-11-18T12:00:00.000Z'),
        }),
      },
    });

    await expect(service.assignInstance(tenantId, approverId, instanceId, {
      assigneeUserId: delegateId,
      reason: 'Même affectation',
      idempotencyKey: 'same-assignment-key',
      dueAt: '2026-11-19T12:00:00.000Z',
    })).rejects.toMatchObject({
      response: { code: 'IDEMPOTENCY_KEY_REUSED' },
    });
    expect(workflowRepository.createAssignment).not.toHaveBeenCalled();
  });
});
