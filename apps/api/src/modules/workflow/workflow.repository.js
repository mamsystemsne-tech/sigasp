'use strict';

const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

function orderAssignmentHistory(assignments) {
  const grouped = new Map();
  for (const assignment of assignments) {
    const key = `${assignment.instanceVersion}\0${assignment.state}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(assignment);
  }

  const ordered = [];
  const steps = [...grouped.values()].sort((left, right) => (
    left[0].instanceVersion - right[0].instanceVersion
    || left[0].state.localeCompare(right[0].state)
  ));
  for (const step of steps) {
    const successors = new Map(step
      .filter((assignment) => assignment.replacesAssignmentId)
      .map((assignment) => [assignment.replacesAssignmentId, assignment]));
    let current = step.find((assignment) => !assignment.replacesAssignmentId);
    let orderedCount = 0;
    while (current) {
      ordered.push(current);
      orderedCount += 1;
      current = successors.get(current.id);
    }
    if (orderedCount !== step.length) {
      throw new Error('Chaîne d’affectation Workflow incohérente.');
    }
  }
  return ordered;
}

class WorkflowRepository {
  constructor(db) {
    this.db = db;
  }

  findPermissions(permissionCodes, trx) {
    return trx('permissions')
      .select('code')
      .whereIn('code', [...new Set(permissionCodes)]);
  }

  async createDefinition(payload, trx) {
    const [definition] = await trx('workflow_definitions')
      .insert({
        tenant_id: payload.tenantId,
        code: payload.code,
        name: payload.name,
        subject_type: payload.subjectType,
        initial_state: payload.initialState,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'code'])
      .ignore()
      .returning(['id']);
    if (!definition) return null;

    await trx('workflow_transitions').insert(payload.transitions.map((transition) => ({
      tenant_id: payload.tenantId,
      definition_id: definition.id,
      from_state: transition.fromState,
      to_state: transition.toState,
      required_permission: transition.requiredPermission,
      requires_different_actor: transition.requiresDifferentActor,
    })));
    return this.getDefinition(payload.tenantId, definition.id, trx);
  }

  findDefinition(tenantId, definitionId, trx) {
    return trx('workflow_definitions')
      .where({ tenant_id: tenantId, id: definitionId })
      .first();
  }

  async getDefinition(tenantId, definitionId, trx) {
    const definition = await this.findDefinition(tenantId, definitionId, trx);
    if (!definition) return null;
    const transitions = await trx('workflow_transitions')
      .select(
        'from_state as fromState',
        'to_state as toState',
        'required_permission as requiredPermission',
        'requires_different_actor as requiresDifferentActor',
      )
      .where({ tenant_id: tenantId, definition_id: definitionId })
      .orderBy('from_state')
      .orderBy('to_state');
    return {
      id: definition.id,
      code: definition.code,
      name: definition.name,
      subjectType: definition.subject_type,
      initialState: definition.initial_state,
      createdBy: definition.created_by,
      createdAt: definition.created_at,
      transitions,
    };
  }

  async listDefinitions(tenantId, trx) {
    const definitions = await trx('workflow_definitions')
      .select('id')
      .where({ tenant_id: tenantId })
      .orderBy('code');
    const items = [];
    for (const definition of definitions) {
      items.push(await this.getDefinition(tenantId, definition.id, trx));
    }
    return items;
  }

  findInstanceByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('workflow_instances')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  findInstanceBySubject(tenantId, definitionId, subjectType, subjectId, trx) {
    return trx('workflow_instances')
      .where({
        tenant_id: tenantId,
        definition_id: definitionId,
        subject_type: subjectType,
        subject_id: subjectId,
      })
      .first();
  }

  findInstancesBySubject(tenantId, subjectType, subjectId, trx) {
    return trx('workflow_instances')
      .select('id', 'definition_id as definitionId', 'state')
      .where({
        tenant_id: tenantId,
        subject_type: subjectType,
        subject_id: subjectId,
      })
      .orderBy('id');
  }

  findInstance(tenantId, instanceId, trx, lock = false) {
    const query = trx('workflow_instances')
      .where({ tenant_id: tenantId, id: instanceId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async createInstance(payload, trx) {
    const [instance] = await trx('workflow_instances')
      .insert({
        tenant_id: payload.tenantId,
        definition_id: payload.definitionId,
        subject_type: payload.subjectType,
        subject_id: payload.subjectId,
        state: payload.initialState,
        idempotency_key: payload.idempotencyKey,
        metadata: JSON.stringify(payload.metadata),
        created_by: payload.createdBy,
      })
      .onConflict()
      .ignore()
      .returning(['id']);
    if (!instance) return null;

    return this.getInstance(payload.tenantId, instance.id, trx);
  }

  async getInstance(tenantId, instanceId, trx) {
    const instance = await this.findInstance(tenantId, instanceId, trx);
    if (!instance) return null;
    const actions = await trx('workflow_actions')
      .select(
        'id',
        'from_state as fromState',
        'to_state as toState',
        'actor_user_id as actorUserId',
        'reason',
        'metadata',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, instance_id: instanceId })
      .orderBy('created_at')
      .orderBy('id');
    const assignmentRows = await trx('workflow_assignments')
      .select(
        'id',
        'state',
        'instance_version as instanceVersion',
        'assignee_user_id as assigneeUserId',
        'actor_user_id as actorUserId',
        'event_type as eventType',
        'replaces_assignment_id as replacesAssignmentId',
        'deadline_at as deadlineAt',
        'reason',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, instance_id: instanceId })
      .orderBy('created_at')
      .orderBy('id');
    const assignments = orderAssignmentHistory(assignmentRows);
    const currentAssignment = await this.findCurrentAssignment(tenantId, instance, trx);
    return {
      id: instance.id,
      definitionId: instance.definition_id,
      subjectType: instance.subject_type,
      subjectId: instance.subject_id,
      state: instance.state,
      metadata: instance.metadata,
      version: instance.version,
      createdBy: instance.created_by,
      createdAt: instance.created_at,
      updatedAt: instance.updated_at,
      actions,
      assignments,
      currentAssignment,
    };
  }

  findTransition(tenantId, definitionId, fromState, toState, trx) {
    return trx('workflow_transitions')
      .where({
        tenant_id: tenantId,
        definition_id: definitionId,
        from_state: fromState,
        to_state: toState,
      })
      .first();
  }

  findActionByIdempotencyKey(tenantId, instanceId, idempotencyKey, trx) {
    return trx('workflow_actions')
      .where({
        tenant_id: tenantId,
        instance_id: instanceId,
        idempotency_key: idempotencyKey,
      })
      .first();
  }

  findAssignmentByIdempotencyKey(tenantId, instanceId, idempotencyKey, trx) {
    return trx('workflow_assignments')
      .where({
        tenant_id: tenantId,
        instance_id: instanceId,
        idempotency_key: idempotencyKey,
      })
      .first();
  }

  async findCurrentAssignment(tenantId, instance, trx) {
    const assignment = await trx('workflow_assignments as assignment')
      .select(
        'assignment.id',
        'assignment.state',
        'assignment.instance_version as instanceVersion',
        'assignment.assignee_user_id as assigneeUserId',
        'assignment.actor_user_id as actorUserId',
        'assignment.event_type as eventType',
        'assignment.replaces_assignment_id as replacesAssignmentId',
        'assignment.deadline_at as deadlineAt',
        'assignment.idempotency_key as idempotencyKey',
        'assignment.reason',
        'assignment.created_at as createdAt',
      )
      .where({
        'assignment.tenant_id': tenantId,
        'assignment.instance_id': instance.id,
        'assignment.instance_version': instance.version,
        'assignment.state': instance.state,
      })
      .whereNotExists((query) => {
        query.select(trx.raw('1'))
          .from('workflow_assignments as successor')
          .whereColumn('successor.tenant_id', 'assignment.tenant_id')
          .whereColumn('successor.instance_id', 'assignment.instance_id')
          .whereColumn('successor.instance_version', 'assignment.instance_version')
          .whereColumn('successor.state', 'assignment.state')
          .whereColumn('successor.replaces_assignment_id', 'assignment.id');
      })
      .first();
    return assignment || null;
  }

  listOverdueAssignments(tenantId, trx) {
    return trx('workflow_instances as instance')
      .join('workflow_assignments as assignment', function joinCurrentAssignment() {
        this.on('assignment.tenant_id', '=', 'instance.tenant_id')
          .andOn('assignment.instance_id', '=', 'instance.id')
          .andOn('assignment.instance_version', '=', 'instance.version')
          .andOn('assignment.state', '=', 'instance.state');
      })
      .select(
        'instance.id as instanceId',
        'instance.definition_id as definitionId',
        'instance.subject_type as subjectType',
        'instance.subject_id as subjectId',
        'instance.state',
        'instance.version',
        'assignment.assignee_user_id as assigneeUserId',
        'assignment.deadline_at as dueAt',
      )
      .where('instance.tenant_id', tenantId)
      .whereNotNull('assignment.deadline_at')
      .where('assignment.deadline_at', '<', trx.fn.now())
      .whereExists((query) => {
        query.select(trx.raw('1'))
          .from('workflow_transitions as transition')
          .whereColumn('transition.tenant_id', 'instance.tenant_id')
          .whereColumn('transition.definition_id', 'instance.definition_id')
          .whereColumn('transition.from_state', 'instance.state');
      })
      .whereNotExists((query) => {
        query.select(trx.raw('1'))
          .from('workflow_assignments as successor')
          .whereColumn('successor.tenant_id', 'assignment.tenant_id')
          .whereColumn('successor.instance_id', 'assignment.instance_id')
          .whereColumn('successor.instance_version', 'assignment.instance_version')
          .whereColumn('successor.state', 'assignment.state')
          .whereColumn('successor.replaces_assignment_id', 'assignment.id');
      })
      .orderBy('assignment.deadline_at')
      .orderBy('instance.id')
      .limit(100);
  }

  userCanTransitionFromState(tenantId, userId, definitionId, state, createdBy, trx) {
    const query = trx('workflow_transitions')
      .join(
        'role_permissions',
        'role_permissions.permission_code',
        'workflow_transitions.required_permission',
      )
      .join('user_roles', 'user_roles.role_code', 'role_permissions.role_code')
      .join('users', function joinActiveTenantUser() {
        this.on('users.tenant_id', '=', 'user_roles.tenant_id')
          .andOn('users.id', '=', 'user_roles.user_id');
      })
      .where({
        'workflow_transitions.tenant_id': tenantId,
        'workflow_transitions.definition_id': definitionId,
        'workflow_transitions.from_state': state,
        'user_roles.tenant_id': tenantId,
        'user_roles.user_id': userId,
        'users.tenant_id': tenantId,
        'users.id': userId,
        'users.is_active': true,
      });
    if (createdBy) {
      query.andWhere((builder) => {
        builder
          .where('workflow_transitions.requires_different_actor', false)
          .orWhereNot('users.id', createdBy);
      });
    }
    return query.first('workflow_transitions.required_permission');
  }

  listAssignmentCandidates(tenantId, definitionId, state, createdBy, trx) {
    const query = trx('workflow_transitions as transition')
      .join('role_permissions as permission', 'permission.permission_code', 'transition.required_permission')
      .join('user_roles as user_role', function joinTenantRole() {
        this.on('user_role.role_code', '=', 'permission.role_code')
          .andOn('user_role.tenant_id', '=', 'transition.tenant_id');
      })
      .join('users as candidate', function joinTenantUser() {
        this.on('candidate.tenant_id', '=', 'user_role.tenant_id')
          .andOn('candidate.id', '=', 'user_role.user_id');
      })
      .where('transition.tenant_id', tenantId)
      .where('transition.definition_id', definitionId)
      .where('transition.from_state', state)
      .where('candidate.is_active', true)
      .select({ id: 'candidate.id', displayName: 'candidate.display_name' })
      .distinct()
      .orderBy('candidate.display_name')
      .orderBy('candidate.id')
      .limit(200);
    if (createdBy) {
      query.andWhere((builder) => {
        builder.where('transition.requires_different_actor', false)
          .orWhereNot('candidate.id', createdBy);
      });
    }
    return query;
  }

  async createAssignment(payload, trx) {
    const [assignment] = await trx('workflow_assignments')
      .insert({
        tenant_id: payload.tenantId,
        instance_id: payload.instanceId,
        instance_version: payload.instanceVersion,
        state: payload.state,
        assignee_user_id: payload.assigneeUserId,
        actor_user_id: payload.actorUserId,
        event_type: payload.eventType,
        replaces_assignment_id: payload.replacesAssignmentId,
        deadline_at: payload.deadlineAt,
        deadline_specified: payload.deadlineSpecified,
        idempotency_key: payload.idempotencyKey,
        reason: payload.reason,
      })
      .onConflict(['tenant_id', 'instance_id', 'idempotency_key'])
      .ignore()
      .returning(['id']);
    if (!assignment) return null;
    return trx('workflow_assignments')
      .select(
        'id',
        'state',
        'instance_version as instanceVersion',
        'assignee_user_id as assigneeUserId',
        'actor_user_id as actorUserId',
        'event_type as eventType',
        'replaces_assignment_id as replacesAssignmentId',
        'deadline_at as deadlineAt',
        'idempotency_key as idempotencyKey',
        'reason',
        'created_at as createdAt',
      )
      .where({ tenant_id: payload.tenantId, id: assignment.id })
      .first();
  }

  userHasPermission(tenantId, userId, permission, trx) {
    return trx('user_roles')
      .join('role_permissions', 'role_permissions.role_code', 'user_roles.role_code')
      .where({
        'user_roles.tenant_id': tenantId,
        'user_roles.user_id': userId,
        'role_permissions.permission_code': permission,
      })
      .first('role_permissions.permission_code');
  }

  async createAction(payload, trx) {
    const [action] = await trx('workflow_actions')
      .insert({
        tenant_id: payload.tenantId,
        instance_id: payload.instanceId,
        definition_id: payload.definitionId,
        from_state: payload.fromState,
        to_state: payload.toState,
        actor_user_id: payload.actorUserId,
        idempotency_key: payload.idempotencyKey,
        reason: payload.reason,
        metadata: JSON.stringify(payload.metadata),
      })
      .onConflict(['tenant_id', 'instance_id', 'idempotency_key'])
      .ignore()
      .returning(['id']);
    return action || null;
  }

  updateInstanceState(tenantId, instance, toState, trx) {
    return trx('workflow_instances')
      .where({
        tenant_id: tenantId,
        id: instance.id,
        state: instance.state,
        version: instance.version,
      })
      .update({
        state: toState,
        version: instance.version + 1,
        updated_at: trx.fn.now(),
      })
      .returning(['id']);
  }

  recordAudit(payload, trx) {
    return trx('audit_logs').insert({
      tenant_id: payload.tenantId,
      actor_user_id: payload.actorUserId,
      action: payload.action,
      entity_type: 'workflow_instance',
      entity_id: payload.entityId,
      metadata: JSON.stringify(payload.metadata),
    });
  }
}

Inject(KNEX)(WorkflowRepository, undefined, 0);
Injectable()(WorkflowRepository);

module.exports = { WorkflowRepository };
