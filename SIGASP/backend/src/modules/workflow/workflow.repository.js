// Repository placeholder — abstrait l'accès aux tables de workflow

class WorkflowRepository {
  constructor(db) {
    this.db = db; // instance knex ou autre
  }

  // Definitions
  async createDefinition(def, executor = this.db) {
    const [created] = await executor('workflow_definitions')
      .insert({
        name: def.name,
        description: def.description || null,
        metadata: def.metadata || {},
        tenant_id: def.tenant_id || null,
        organization_id: def.organization_id || null,
        created_by: def.created_by || null
      })
      .returning('*');
    return created;
  }

  async listDefinitions(executor = this.db) {
    return executor('workflow_definitions').select('*').orderBy('created_at', 'desc');
  }

  async getDefinitionById(id, executor = this.db) {
    return executor('workflow_definitions').where({ id }).first();
  }

  async getDefinitionWithRelations(id, executor = this.db) {
    const definition = await this.getDefinitionById(id, executor);
    if (!definition) return null;

    const steps = await executor('workflow_steps')
      .where({ definition_id: id })
      .orderBy('ordinal', 'asc');

    const transitions = await executor('workflow_transitions').where({ definition_id: id });
    return { ...definition, steps, transitions };
  }

  async createSteps(definitionId, steps, createdBy, executor = this.db) {
    if (!Array.isArray(steps) || steps.length === 0) return [];
    const rows = steps.map((step, index) => ({
      definition_id: definitionId,
      name: step.name,
      ordinal: Number(step.ordinal ?? index),
      meta: step.meta || {},
      tenant_id: step.tenant_id || null,
      organization_id: step.organization_id || null,
      created_by: createdBy || null
    }));
    return executor('workflow_steps').insert(rows).returning('*');
  }

  async createTransitions(definitionId, transitions, createdBy, executor = this.db) {
    if (!Array.isArray(transitions) || transitions.length === 0) return [];
    const rows = transitions.map((transition) => ({
      definition_id: definitionId,
      from_state: transition.from_state,
      to_state: transition.to_state,
      guard: transition.guard || {},
      tenant_id: transition.tenant_id || null,
      organization_id: transition.organization_id || null,
      created_by: createdBy || null
    }));
    return executor('workflow_transitions').insert(rows).returning('*');
  }

  // Instances
  async createInstance(instance, executor = this.db) {
    const [created] = await executor('workflow_instances').insert(instance).returning('*');
    return created;
  }

  async listInstances(filter = {}, executor = this.db) {
    const query = executor('workflow_instances').select('*').orderBy('created_at', 'desc');
    if (filter.definitionId) query.where({ definition_id: filter.definitionId });
    if (filter.state) query.where({ state: filter.state });
    return query;
  }

  async getInstanceById(id, executor = this.db) {
    return executor('workflow_instances').where({ id }).first();
  }

  async updateInstanceState(id, newState, byUser, executor = this.db) {
    await executor('workflow_instances').where({ id }).update({ state: newState, updated_by: byUser, updated_at: executor.fn.now() });
    return this.getInstanceById(id, executor);
  }

  // Actions / History
  async logAction(action, executor = this.db) {
    const [created] = await executor('workflow_actions').insert(action).returning('*');
    return created;
  }

  async isTransitionAllowed(definitionId, fromState, toState, executor = this.db) {
    const row = await executor('workflow_transitions')
      .where({ definition_id: definitionId, from_state: fromState, to_state: toState })
      .first();
    return !!row;
  }

  async appendHistory(entry, executor = this.db) {
    const [created] = await executor('workflow_history').insert(entry).returning('*');
    return created;
  }
}

module.exports = WorkflowRepository;
