/**
 * Module utilitaire partagé : workflowEngine.js.
 *
 * Définit un moteur de workflows simple pour valider les transitions d'état
 * métier et prévenir les transitions invalides du domaine.
 */

const { createError } = require("./errors");

function createWorkflow({ name, initial, transitions }) {
  const normalizedTransitions = Object.entries(transitions).reduce((acc, [from, targets]) => {
    acc[from] = new Set(targets);
    return acc;
  }, {});

  function canTransition(from, to) {
    if (from === to) {
      return true;
    }

    return Boolean(normalizedTransitions[from]?.has(to));
  }

  function assertTransition(from, to, context = {}) {
    if (canTransition(from, to)) {
      return true;
    }

    throw createError(`Transition ${name} invalide: ${from} -> ${to}`, 409, {
      workflow: name,
      from,
      to,
      ...context
    }, "INVALID_WORKFLOW_TRANSITION");
  }

  return {
    canTransition,
    assertTransition,
    initial,
    name,
    transitions: normalizedTransitions
  };
}

const purchaseWorkflow = createWorkflow({
  name: "purchase",
  initial: "PENDING",
  transitions: {
    PENDING: ["PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"],
    PARTIALLY_RECEIVED: ["RECEIVED", "CANCELLED"],
    RECEIVED: [],
    CANCELLED: []
  }
});

module.exports = {
  createWorkflow,
  purchaseWorkflow
};
