/**
 * Aide à la gestion des événements du cœur de l'application : eventBus.js.
 *
 * Définit un bus d'événements interne simple pour publier et souscrire aux
 * événements métier transverses.
 */

class EventBus {
  constructor() {
    this.handlers = new Map();
  }

  subscribe(eventName, handler) {
    // Enregistre un gestionnaire d'événement pour un nom d'événement donné.
    const handlers = this.handlers.get(eventName) || new Set();
    handlers.add(handler);
    this.handlers.set(eventName, handlers);

    return () => {
      handlers.delete(handler);
      if (!handlers.size) {
        this.handlers.delete(eventName);
      }
    };
  }

  async publish(eventName, payload, context = {}) {
    // Dispatche un événement à tous les abonnés enregistrés.
    const handlers = Array.from(this.handlers.get(eventName) || []);
    const envelope = {
      eventName,
      payload,
      context,
      occurredAt: new Date().toISOString()
    };

    for (const handler of handlers) {
      await handler(envelope);
    }

    return envelope;
  }
}

module.exports = {
  EventBus,
  eventBus: new EventBus()
};
