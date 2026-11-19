// Service basique pour la gestion des workflows

const DEFAULT_STATES = [
  'Draft',
  'Submitted',
  'Reviewed',
  'Approved',
  'Executed',
  'Closed',
];

class WorkflowService {
  constructor(repository, eventBus) {
    this.repo = repository;
    this.events = eventBus;
  }

  getStates() {
    return DEFAULT_STATES.slice();
  }

  async defineDefinition(def, createdBy) {
    return this.repo.db.transaction(async (trx) => {
      const definition = await this.repo.createDefinition({
        name: def.name,
        description: def.description,
        metadata: def.metadata,
        tenant_id: def.tenant_id,
        organization_id: def.organization_id,
        created_by: createdBy || null
      }, trx);

      await this.repo.createSteps(definition.id, def.steps, createdBy, trx);
      await this.repo.createTransitions(definition.id, def.transitions, createdBy, trx);
      return this.repo.getDefinitionWithRelations(definition.id, trx);
    });
  }

  async createInstance(definitionId, payload, createdBy) {
    const instance = await this.repo.createInstance({
      definition_id: definitionId,
      state: 'Draft',
      data: payload,
      tenant_id: payload?.tenant_id || null,
      organization_id: payload?.organization_id || null,
      created_by: createdBy || null
    });
    this.events.emit('instance.created', instance);
    return instance;
  }

  async transitionInstance(instanceId, toState, byUser) {
    const instance = await this.repo.getInstanceById(instanceId);
    if (!instance) throw new Error('Instance not found');
    const fromState = instance.state;
    // validate the transition via workflow_transitions
    const allowed = await this.repo.isTransitionAllowed(instance.definition_id, fromState, toState);
    if (!allowed) throw new Error(`Transition from ${fromState} to ${toState} is not allowed`);

    const updated = await this.repo.updateInstanceState(instanceId, toState, byUser);
    const action = await this.repo.logAction({
      instance_id: instanceId,
      from_state: fromState,
      to_state: toState,
      by: byUser,
    });

    // Append a snapshot to history
    await this.repo.appendHistory({
      instance_id: instanceId,
      action_id: action.id,
      snapshot: updated,
      logged_at: new Date().toISOString()
    });
    this.events.emit('instance.transition', { instanceId, fromState, toState, byUser });
    return { instance: updated, action };
  }
}

module.exports = { WorkflowService, DEFAULT_STATES };
