"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextAreaField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function newIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function WorkflowTransitionForm({ api, instance, transitions, onSaved, onRefresh }) {
  const [toState, setToState] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [idempotencyKey] = useState(newIdempotencyKey);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.transitionWorkflowInstance(instance.id, {
        toState,
        reason,
        idempotencyKey,
      });
      onSaved();
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LibraryFormPanel
      id="workflow-transition-form"
      title="Faire progresser l’instance"
      description="Les transitions proposées viennent du graphe de la définition. Le serveur vérifie de nouveau le rôle, l’affectation et la séparation des tâches."
    >
      <form className="field-stack" onSubmit={submit}>
        <SelectField id="workflow-transition-target" label="État cible" value={toState}
          onChange={(event) => setToState(event.target.value)} required>
          <option value="">Choisir une transition</option>
          {transitions.map((transition) => (
            <option key={`${transition.fromState}:${transition.toState}`} value={transition.toState}>
              {transition.fromState} → {transition.toState}
            </option>
          ))}
        </SelectField>
        <TextAreaField id="workflow-transition-reason" label="Motif" minLength={2} maxLength={2000}
          value={reason} onChange={(event) => setReason(event.target.value)} required />
        {error && <AlertMessage title="Transition refusée" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={submitting || !toState || reason.trim().length < 2}>
            {submitting ? "Enregistrement…" : "Confirmer la transition"}
          </Button>
          {error && <Button type="button" variant="secondary" disabled={submitting} onClick={onRefresh}>
            Recharger l’instance
          </Button>}
        </div>
      </form>
    </LibraryFormPanel>
  );
}
