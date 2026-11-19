/**
 * Dependency injection plugin.
 *
 * Initialise les dépendances partagées et expose un container simple sur
 * `fastify.di` ainsi qu'un bus d'événements global `fastify.events`.
 */

const fp = require('fastify-plugin');
const WorkflowRepository = require('../modules/workflow/workflow.repository');
const workflowEvents = require('../modules/workflow/workflow.events');

async function diPlugin(fastify) {
  const workflowRepo = new WorkflowRepository(fastify.db);

  fastify.decorate('di', {
    workflowRepo,
    eventBus: workflowEvents
  });

  fastify.decorate('events', workflowEvents);
}

module.exports = fp(diPlugin, {
  name: 'di-plugin'
});
