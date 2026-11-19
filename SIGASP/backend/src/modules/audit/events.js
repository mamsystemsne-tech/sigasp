/**
 * Module backend : modules/audit/events.js.
 *
 * Ce fichier fait partie du domaine métier ou de l'API backend et doit être
 * documenté par un commentaire d'en-tête décrivant sa responsabilité.
 */

const { EventEmitter } = require('events');

class AuditEventBus extends EventEmitter {}

module.exports = new AuditEventBus();
