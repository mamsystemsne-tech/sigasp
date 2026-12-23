require('reflect-metadata');
const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { TransactionService } = require('../src/database/transaction.service');
const { WorkflowRepository } = require('../src/modules/workflow/workflow.repository');
const { WorkflowService } = require('../src/modules/workflow/workflow.service');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL workflow approval integration', () => {
  let migrationDb;
  let runtimeDb;
  let service;
  let tenantId;
  let requesterId;
  let approverId;
  let delegateId;
  let definitionId;
  let subjectId;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    const env = parseEnvironment(process.env);
    runtimeDb = knexFactory(createKnexEnvironments(env, 'runtime').test);
    await migrationDb.migrate.latest();
    service = new WorkflowService(
      new WorkflowRepository(runtimeDb),
      new TransactionService(runtimeDb),
    );

    const [tenant] = await migrationDb('tenants')
      .insert({ code: `WORKFLOW-TEST-${randomUUID()}`, name: 'Workflow integration test' })
      .returning(['id']);
    tenantId = tenant.id;
    subjectId = randomUUID();

    const users = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const created = await trx('users')
        .insert([
          {
            tenant_id: tenantId,
            email: `requester-${randomUUID()}@example.test`,
            password_hash: 'integration-only',
            display_name: 'Workflow Requester',
          },
          {
            tenant_id: tenantId,
            email: `approver-${randomUUID()}@example.test`,
            password_hash: 'integration-only',
            display_name: 'Workflow Approver',
          },
          {
            tenant_id: tenantId,
            email: `delegate-${randomUUID()}@example.test`,
            password_hash: 'integration-only',
            display_name: 'Workflow Delegate',
          },
        ])
        .returning(['id']);
      await trx('user_roles').insert([created[1], created[2]].map((user) => ({
        tenant_id: tenantId,
        user_id: user.id,
        role_code: 'WORKFLOW_MANAGER',
        assigned_by: created[0].id,
      })));
      return created;
    });
    [requesterId, approverId, delegateId] = users.map((user) => user.id);
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  it('creates an idempotent approval workflow and enforces role and separation rules', async () => {
    const definition = await service.createDefinition(tenantId, requesterId, {
      code: 'GENERIC-APPROVAL',
      name: 'Approbation générique',
      subjectType: 'invoice',
      initialState: 'pending',
      transitions: [
        {
          fromState: 'pending',
          toState: 'approved',
          requiredPermission: 'workflow:approve',
          requiresDifferentActor: true,
        },
        {
          fromState: 'pending',
          toState: 'rejected',
          requiredPermission: 'workflow:approve',
          requiresDifferentActor: true,
        },
      ],
    });
    definitionId = definition.id;

    const instancePayload = {
      definitionId,
      subjectType: 'invoice',
      subjectId,
      idempotencyKey: randomUUID(),
      metadata: { reference: 'TR-001' },
    };
    const instance = await service.createInstance(tenantId, requesterId, instancePayload);
    expect(instance.state).toBe('pending');
    expect(instance.actions).toHaveLength(0);
    expect((await service.createInstance(tenantId, requesterId, instancePayload)).id)
      .toBe(instance.id);
    expect(await service.listDefinitions(tenantId)).toHaveLength(1);
    const candidates = await service.listAssignmentCandidates(tenantId, instance.id);
    expect(candidates.map((candidate) => candidate.id).sort()).toEqual([approverId, delegateId].sort());
    expect(candidates.every((candidate) => candidate.displayName)).toBe(true);
    await expect(service.listAssignmentCandidates(tenantId, randomUUID())).rejects.toMatchObject({
      response: { code: 'WORKFLOW_INSTANCE_NOT_FOUND' },
    });

    const assignmentPayload = {
      assigneeUserId: delegateId,
      reason: 'Affectation à un approbateur actif',
      idempotencyKey: randomUUID(),
      dueAt: new Date(Date.now() - 60000).toISOString(),
    };
    await expect(service.assignInstance(
      tenantId,
      requesterId,
      instance.id,
      assignmentPayload,
    )).rejects.toMatchObject({
      response: { code: 'WORKFLOW_ASSIGN_FORBIDDEN' },
    });
    const [assigned, assignmentReplay] = await Promise.all([
      service.assignInstance(tenantId, approverId, instance.id, assignmentPayload),
      service.assignInstance(tenantId, approverId, instance.id, assignmentPayload),
    ]);
    expect(assigned.currentAssignment).toMatchObject({
      assigneeUserId: delegateId,
      eventType: 'assigned',
      instanceVersion: 1,
    });
    expect(assigned.currentAssignment.deadlineAt).toEqual(new Date(assignmentPayload.dueAt));
    expect(assignmentReplay.assignments).toHaveLength(1);

    const delegationPayload = {
      assigneeUserId: approverId,
      reason: 'Délégation par le responsable courant',
      idempotencyKey: randomUUID(),
    };
    const delegated = await service.delegateInstance(
      tenantId,
      delegateId,
      instance.id,
      delegationPayload,
    );
    expect(delegated.currentAssignment).toMatchObject({
      assigneeUserId: approverId,
      eventType: 'delegated',
      replacesAssignmentId: assigned.currentAssignment.id,
    });
    expect(delegated.currentAssignment.deadlineAt).toEqual(new Date(assignmentPayload.dueAt));
    await expect(service.listOverdue(tenantId)).resolves.toEqual([
      expect.objectContaining({
        instanceId: instance.id,
        assigneeUserId: approverId,
        dueAt: new Date(assignmentPayload.dueAt),
      }),
    ]);
    expect(delegated.assignments.map((assignment) => assignment.eventType))
      .toEqual(['assigned', 'delegated']);
    expect((await service.assignInstance(
      tenantId,
      approverId,
      instance.id,
      assignmentPayload,
    )).assignments).toHaveLength(2);

    const decision = {
      toState: 'approved',
      reason: 'Contrôle indépendant',
      idempotencyKey: randomUUID(),
      metadata: { checked: true },
    };
    await expect(service.transitionInstance(tenantId, requesterId, instance.id, decision))
      .rejects.toMatchObject({ response: { code: 'WORKFLOW_SEPARATION_OF_DUTIES' } });
    await expect(service.transitionInstance(tenantId, delegateId, instance.id, decision))
      .rejects.toMatchObject({ response: { code: 'WORKFLOW_ASSIGNEE_REQUIRED' } });

    const [first, replay] = await Promise.all([
      service.transitionInstance(tenantId, approverId, instance.id, decision),
      service.transitionInstance(tenantId, approverId, instance.id, decision),
    ]);
    expect(first.state).toBe('approved');
    expect(first.currentAssignment).toBeNull();
    expect(first.assignments).toHaveLength(2);
    await expect(service.listOverdue(tenantId)).resolves.toEqual([]);
    expect(replay.state).toBe('approved');
    expect(first.version).toBe(2);
    expect(first.actions).toHaveLength(1);

    await expect(service.transitionInstance(tenantId, approverId, instance.id, {
      ...decision,
      toState: 'rejected',
    })).rejects.toMatchObject({ response: { code: 'IDEMPOTENCY_KEY_REUSED' } });

    const audits = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: tenantId, entity_id: instance.id })
        .select('action');
    });
    expect(audits.map((audit) => audit.action).sort()).toEqual([
      'workflow.instance.assigned',
      'workflow.instance.created',
      'workflow.instance.delegated',
      'workflow.transition.applied',
    ]);

    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('workflow_assignments')
        .where({ tenant_id: tenantId, instance_id: instance.id })
        .update({ reason: 'mutated' });
    })).rejects.toThrow(/workflow_assignments are immutable/);
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('workflow_actions')
        .where({ tenant_id: tenantId, instance_id: instance.id })
        .update({ reason: 'mutated' });
    })).rejects.toThrow(/workflow_actions are immutable/);
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('workflow_definitions')
        .where({ tenant_id: tenantId, id: definitionId })
        .update({ name: 'mutated' });
    })).rejects.toThrow(/workflow definitions are immutable/);

    const [otherTenant] = await migrationDb('tenants')
      .insert({ code: `WORKFLOW-OTHER-${randomUUID()}`, name: 'Other workflow tenant' })
      .returning(['id']);
    await expect(service.getInstance(otherTenant.id, instance.id))
      .rejects.toMatchObject({ response: { code: 'WORKFLOW_INSTANCE_NOT_FOUND' } });
  });

  it('caps the tenant-scoped overdue list at 100 current assignments', async () => {
    const now = new Date(Date.now() - 60000);
    await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const instances = Array.from({ length: 101 }, () => ({
        tenant_id: tenantId,
        definition_id: definitionId,
        subject_type: 'invoice',
        subject_id: randomUUID(),
        state: 'pending',
        idempotency_key: randomUUID(),
        created_by: requesterId,
      }));
      const inserted = await trx('workflow_instances')
        .insert(instances)
        .returning(['id']);
      await trx('workflow_assignments').insert(inserted.map((instance) => ({
        tenant_id: tenantId,
        instance_id: instance.id,
        instance_version: 1,
        state: 'pending',
        assignee_user_id: delegateId,
        actor_user_id: approverId,
        event_type: 'assigned',
        replaces_assignment_id: null,
        deadline_at: now,
        deadline_specified: true,
        idempotency_key: randomUUID(),
        reason: 'Deadline cap integration fixture',
      })));
    });

    const overdue = await service.listOverdue(tenantId);
    expect(overdue).toHaveLength(100);
    expect(overdue.every((assignment) => assignment.dueAt.getTime() < Date.now()))
      .toBe(true);

    const [otherTenant] = await migrationDb('tenants')
      .insert({ code: `WORKFLOW-ISOLATION-${randomUUID()}`, name: 'Isolated tenant' })
      .returning(['id']);
    await expect(service.listOverdue(otherTenant.id)).resolves.toEqual([]);
  });
});
