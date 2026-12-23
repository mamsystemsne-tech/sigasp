"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextField, TextAreaField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function idempotencyKey() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function SaveError({ error, title }) {
  return error ? <AlertMessage title={title} requestId={error.requestId}>{error.message}</AlertMessage> : null;
}

export function WorkflowDefinitionForm({ api, onSaved, onCancel }) {
  const [form, setForm] = useState({ code: "", name: "", subjectType: "", initialState: "draft" });
  const [edges, setEdges] = useState([{ fromState: "draft", toState: "pending", requiredPermission: "workflow:approve", requiresDifferentActor: true }]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  function updateEdge(index, key, value) {
    setEdges((current) => current.map((edge, position) => position === index ? { ...edge, [key]: value } : edge));
  }
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(null);
    try { await api.createWorkflowDefinition({ ...form, transitions: edges }); onSaved(); }
    catch (err) { setError(describeApiError(err)); } finally { setBusy(false); }
  }
  return <LibraryFormPanel id="workflow-definition-form" title="Créer une définition immuable"
    description="Le graphe ne pourra plus être modifié après création. Vérifiez chaque état, permission et séparation des tâches avant validation.">
    <form id="workflow-definition-form" className="field-stack" onSubmit={submit}>
      <div className="form-grid form-grid--two">
        <TextField id="workflow-definition-code" label="Code" maxLength={80} value={form.code} onChange={(e) => update("code", e.target.value)} required />
        <TextField id="workflow-definition-name" label="Nom" maxLength={180} value={form.name} onChange={(e) => update("name", e.target.value)} required />
        <TextField id="workflow-definition-subject" label="Type de ressource" hint="Code métier accepté par le serveur, par exemple STOCK_TRANSFER." maxLength={80} value={form.subjectType} onChange={(e) => update("subjectType", e.target.value)} required />
        <TextField id="workflow-definition-initial" label="État initial" maxLength={40} value={form.initialState} onChange={(e) => update("initialState", e.target.value)} required />
      </div>
      <h4>Transitions</h4>
      {edges.map((edge, index) => <div className="form-grid form-grid--two" key={index}>
        <TextField id={`workflow-edge-from-${index}`} label={`État de départ ${index + 1}`} value={edge.fromState} onChange={(e) => updateEdge(index, "fromState", e.target.value)} required />
        <TextField id={`workflow-edge-to-${index}`} label={`État cible ${index + 1}`} value={edge.toState} onChange={(e) => updateEdge(index, "toState", e.target.value)} required />
        <TextField id={`workflow-edge-permission-${index}`} label={`Permission requise ${index + 1}`} value={edge.requiredPermission} onChange={(e) => updateEdge(index, "requiredPermission", e.target.value)} required />
        <label className="field"><span className="field-label">Séparation des tâches</span><span><input type="checkbox" checked={edge.requiresDifferentActor} onChange={(e) => updateEdge(index, "requiresDifferentActor", e.target.checked)} /> L’acteur doit différer du créateur</span></label>
        {edges.length > 1 && <Button type="button" variant="quiet" onClick={() => setEdges((current) => current.filter((_, i) => i !== index))}>Retirer cette transition</Button>}
      </div>)}
      <Button type="button" variant="secondary" disabled={edges.length >= 100} onClick={() => setEdges((current) => [...current, { fromState: form.initialState, toState: "approved", requiredPermission: "workflow:approve", requiresDifferentActor: true }])}>Ajouter une transition</Button>
      <SaveError error={error} title="Création de la définition impossible" />
      <div className="form-actions"><Button type="submit" disabled={busy || !form.code.trim() || !form.name.trim() || !form.subjectType.trim() || edges.some((edge) => !edge.fromState.trim() || !edge.toState.trim() || !edge.requiredPermission.trim())}>{busy ? "Création…" : "Créer la définition"}</Button><Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button></div>
    </form>
  </LibraryFormPanel>;
}

export function WorkflowInstanceForm({ api, definitions, onSaved, onCancel }) {
  const [definitionId, setDefinitionId] = useState(""); const [subjectId, setSubjectId] = useState("");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
  const selected = definitions.find((item) => item.id === definitionId);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(null);
    try { const instance = await api.createWorkflowInstance({ definitionId, subjectType: selected.subjectType, subjectId, metadata: {}, idempotencyKey: idempotencyKey() }); onSaved(instance); }
    catch (err) { setError(describeApiError(err)); } finally { setBusy(false); }
  }
  return <LibraryFormPanel id="workflow-instance-form" title="Démarrer une instance Workflow" description="Saisissez l’identifiant UUID de la ressource. Les commandes Procurement, transfert et facture doivent créer leur Workflow avec leur opération métier.">
    <form id="workflow-instance-form" className="field-stack" onSubmit={submit}>
      <SelectField id="workflow-instance-definition" label="Définition" value={definitionId} onChange={(e) => setDefinitionId(e.target.value)} required><option value="">Choisir une définition</option>{definitions.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name} ({item.subjectType})</option>)}</SelectField>
      <TextField id="workflow-instance-subject" label="UUID de la ressource" hint={selected ? `Type transmis : ${selected.subjectType}. Le serveur contrôle le type et les commandes qui exigent une création atomique.` : "Choisissez d’abord une définition."} value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required />
      <SaveError error={error} title="Création de l’instance impossible" />
      <div className="form-actions"><Button type="submit" disabled={busy || !definitionId || !subjectId.trim()}>{busy ? "Création…" : "Démarrer l’instance"}</Button><Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button></div>
    </form>
  </LibraryFormPanel>;
}

export function WorkflowAssignmentForm({ api, instance, delegated = false, onSaved, onCancel }) {
  const [assigneeUserId, setAssigneeUserId] = useState(""); const [reason, setReason] = useState("");
  const [dueAt, setDueAt] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState(null);
  const [candidates, setCandidates] = useState([]); const [candidatesError, setCandidatesError] = useState(null); const [candidatesLoading, setCandidatesLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setCandidatesLoading(true); setCandidatesError(null);
    api.listWorkflowAssignmentCandidates(instance.id)
      .then((result) => { if (active) setCandidates(result); })
      .catch((requestError) => { if (active) setCandidatesError(describeApiError(requestError)); })
      .finally(() => { if (active) setCandidatesLoading(false); });
    return () => { active = false; };
  }, [api, instance.id]);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(null);
    const payload = { assigneeUserId: assigneeUserId.trim(), reason: reason.trim(), idempotencyKey: idempotencyKey() };
    if (!delegated && dueAt) payload.dueAt = new Date(dueAt).toISOString();
    try { const result = delegated ? await api.delegateWorkflowInstance(instance.id, payload) : await api.assignWorkflowInstance(instance.id, payload); onSaved(result); }
    catch (err) { setError(describeApiError(err)); } finally { setBusy(false); }
  }
  return <LibraryFormPanel id={delegated ? "workflow-delegation-form" : "workflow-assignment-form"} title={delegated ? "Déléguer l’étape" : "Affecter ou réaffecter l’étape"} description={delegated ? "La délégation conserve l’échéance courante. Le serveur vérifie que vous êtes responsable ou gestionnaire." : "Entrez l’UUID d’un utilisateur actif autorisé sur une transition sortante. L’API reste l’autorité d’éligibilité."}>
    <form id={delegated ? "workflow-delegation-form" : "workflow-assignment-form"} className="field-stack" onSubmit={submit}>
      <SelectField id="workflow-assignee-id" label="Responsable" value={assigneeUserId} onChange={(e) => setAssigneeUserId(e.target.value)} required disabled={candidatesLoading || candidates.length === 0}>
        <option value="">{candidatesLoading ? "Chargement des candidats…" : "Choisir un utilisateur"}</option>
        {candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.displayName}</option>)}
      </SelectField>
      {candidatesError && <SaveError error={candidatesError} title="Chargement des candidats impossible" />}
      {!candidatesLoading && !candidatesError && candidates.length === 0 && <AlertMessage title="Aucun candidat éligible">Aucun utilisateur actif de ce tenant ne peut traiter une transition depuis cet état.</AlertMessage>}
      {!delegated && <TextField id="workflow-assignment-deadline" label="Échéance (facultative)" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />}
      <TextAreaField id="workflow-assignment-reason" label="Motif" minLength={2} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} required />
      <SaveError error={error} title={delegated ? "Délégation refusée" : "Affectation refusée"} />
      <div className="form-actions"><Button type="submit" disabled={busy || candidatesLoading || Boolean(candidatesError) || !assigneeUserId.trim() || reason.trim().length < 2}>{busy ? "Enregistrement…" : delegated ? "Confirmer la délégation" : "Confirmer l’affectation"}</Button><Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Annuler</Button></div>
    </form>
  </LibraryFormPanel>;
}
