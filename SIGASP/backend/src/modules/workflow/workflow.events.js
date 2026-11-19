/**
 * Module backend : modules/workflow/workflow.events.js.
 *
 * Ce fichier fait partie du domaine métier ou de l'API backend et doit être
 * documenté par un commentaire d'en-tête décrivant sa responsabilité.
 */

const EventEmitter = require('events');

class WorkflowEventBus extends EventEmitter {}

module.exports = new WorkflowEventBus();
