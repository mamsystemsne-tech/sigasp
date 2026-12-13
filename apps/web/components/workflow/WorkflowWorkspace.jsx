"use client";

import { useEffect, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";
import { SurfaceCard } from "../ui/surface-card.jsx";
import { WorkflowTransitionForm } from "./WorkflowTransitionForm.jsx";
import { WorkflowAssignmentForm, WorkflowDefinitionForm, WorkflowInstanceForm } from "./WorkflowCommandForms.jsx";

function hasPermission(user, permission) {
  return Array.isArray(user?.permissions) && user.permissions.includes(permission);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function Reference({ value }) {
  return value ? <code>{value}</code> : "—";
}

function definitionLabel(definition) {
  return definition ? `${definition.code} · ${definition.name}` : null;
}

export function WorkflowWorkspace() {
  const { api, user } = useAuth();
  const canReadWorkflow = hasPermission(user, "workflow:read");
  const canTransitionWorkflow = hasPermission(user, "workflow:transition");
  const canCreateWorkflow = hasPermission(user, "workflow:create");
  const canAssignWorkflow = hasPermission(user, "workflow:assign");
  const canDelegateWorkflow = hasPermission(user, "workflow:delegate");
  const [refreshKey, setRefreshKey] = useState(0);
  const [transitionNotice, setTransitionNotice] = useState("");
  const [definitions, setDefinitions] = useState([]);
  const [definitionsLoading, setDefinitionsLoading] = useState(false);
  const [definitionsError, setDefinitionsError] = useState(null);
  const [overdueAssignments, setOverdueAssignments] = useState(null);
  const [overdueLoading, setOverdueLoading] = useState(false);
  const [overdueError, setOverdueError] = useState(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState(null);
  const [instanceDetail, setInstanceDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [activeForm, setActiveForm] = useState("");

  useEffect(() => {
    if (!canReadWorkflow) return undefined;

    let active = true;
    setDefinitionsLoading(true);
    setDefinitionsError(null);
    api.listWorkflowDefinitions()
      .then((result) => {
        if (active) setDefinitions(result);
      })
      .catch((requestError) => {
        if (active) setDefinitionsError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setDefinitionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadWorkflow, refreshKey]);

  useEffect(() => {
    if (!canReadWorkflow) return undefined;

    let active = true;
    setOverdueLoading(true);
    setOverdueError(null);
    setOverdueAssignments(null);
    api.listOverdueWorkflowAssignments()
      .then((result) => {
        if (active) setOverdueAssignments(result);
      })
      .catch((requestError) => {
        if (active) setOverdueError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setOverdueLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadWorkflow]);

  useEffect(() => {
    if (!canReadWorkflow || !selectedInstanceId) return undefined;

    let active = true;
    setDetailLoading(true);
    setDetailError(null);
    setInstanceDetail(null);
    api.getWorkflowInstance(selectedInstanceId)
      .then((result) => {
        if (active) setInstanceDetail(result);
      })
      .catch((requestError) => {
        if (active) setDetailError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, canReadWorkflow, selectedInstanceId, refreshKey]);

  const definitionsById = new Map(definitions.map((definition) => [definition.id, definition]));
  const overdueColumns = [
    {
      key: "definitionId",
      label: "Définition",
      render: (assignment) => (
        definitionLabel(definitionsById.get(assignment.definitionId))
        || <Reference value={assignment.definitionId} />
      ),
    },
    { key: "subjectType", label: "Type de sujet" },
    { key: "subjectId", label: "Ressource", render: (assignment) => <Reference value={assignment.subjectId} /> },
    { key: "state", label: "État" },
    { key: "assigneeUserId", label: "Responsable", render: (assignment) => <Reference value={assignment.assigneeUserId} /> },
    { key: "dueAt", label: "Échéance", render: (assignment) => formatDateTime(assignment.dueAt) },
    {
      key: "action",
      label: "Détail",
      render: (assignment) => (
        <Button
          variant="quiet"
          aria-label={`Consulter l’instance Workflow ${assignment.instanceId}`}
          onClick={() => {
            setSelectedInstanceId(assignment.instanceId);
            setInstanceDetail(null);
            setDetailError(null);
          }}
        >
          Consulter
        </Button>
      ),
    },
  ];

  const assignmentColumns = [
    { key: "eventType", label: "Événement" },
    { key: "state", label: "État" },
    { key: "assigneeUserId", label: "Responsable", render: (assignment) => <Reference value={assignment.assigneeUserId} /> },
    { key: "deadlineAt", label: "Échéance", render: (assignment) => formatDateTime(assignment.deadlineAt) },
    { key: "reason", label: "Motif" },
    { key: "createdAt", label: "Créé le", render: (assignment) => formatDateTime(assignment.createdAt) },
  ];

  const actionColumns = [
    { key: "fromState", label: "Depuis" },
    { key: "toState", label: "Vers" },
    { key: "actorUserId", label: "Acteur", render: (action) => <Reference value={action.actorUserId} /> },
    { key: "reason", label: "Motif" },
    { key: "createdAt", label: "Date", render: (action) => formatDateTime(action.createdAt) },
  ];

  return (
    <div className="page-stack">
      <header id="workflow" className="page-heading" aria-labelledby="workflow-heading">
        <p className="eyebrow">Workflow · suivi et transitions autorisées</p>
        <h2 id="workflow-heading">Suivi des échéances</h2>
        <p className="page-lede">
          Consultez les affectations courantes échues retournées par l’API,
          limitées à 100 résultats. Une transition n’est proposée que depuis
          l’état courant, selon le graphe de définition et les permissions visibles.
        </p>
      </header>

      {!canReadWorkflow && (
        <AlertMessage title="Permission requise">
          Votre compte doit posséder workflow:read pour consulter les échéances et instances.
        </AlertMessage>
      )}

      {transitionNotice && <AlertMessage title="Transition enregistrée">{transitionNotice}</AlertMessage>}

      {canReadWorkflow && (canCreateWorkflow || canAssignWorkflow) && (
        <SurfaceCard title="Commandes Workflow">
          <p>Les définitions sont immuables. Toute instance créée ici doit respecter les commandes métier qui imposent une création atomique.</p>
          <div className="form-actions">
            {canCreateWorkflow && <Button type="button" variant="secondary" onClick={() => setActiveForm(activeForm === "definition" ? "" : "definition")}>Créer une définition</Button>}
            {canCreateWorkflow && <Button type="button" variant="secondary" onClick={() => setActiveForm(activeForm === "instance" ? "" : "instance")}>Démarrer une instance</Button>}
          </div>
          {activeForm === "definition" && <WorkflowDefinitionForm api={api} onCancel={() => setActiveForm("")} onSaved={() => { setActiveForm(""); setRefreshKey((value) => value + 1); setTransitionNotice("La définition immuable a été créée."); }} />}
          {activeForm === "instance" && <WorkflowInstanceForm api={api} definitions={definitions} onCancel={() => setActiveForm("")} onSaved={(instance) => { setActiveForm(""); setSelectedInstanceId(instance.id); setRefreshKey((value) => value + 1); setTransitionNotice("L’instance a été créée."); }} />}
        </SurfaceCard>
      )}

      {canReadWorkflow && (
        <>
          {definitionsError && (
            <AlertMessage title="Définitions Workflow indisponibles" requestId={definitionsError.requestId}>
              {definitionsError.message}
            </AlertMessage>
          )}
          {definitionsLoading && (
            <p className="loading-note" role="status">Chargement des définitions Workflow…</p>
          )}

          <section className="section-stack" aria-labelledby="workflow-overdue-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">01 · Affectations courantes</p>
                <h3 id="workflow-overdue-title">Échéances dépassées</h3>
              </div>
              <span>{overdueAssignments?.length ?? "—"} / 100</span>
            </div>

            {overdueError && (
              <AlertMessage title="Échéances indisponibles" requestId={overdueError.requestId}>
                {overdueError.message}
              </AlertMessage>
            )}
            {overdueLoading && (
              <p className="loading-note" role="status">Chargement des échéances…</p>
            )}
            {!overdueLoading && overdueAssignments && (
              <DataTable
                caption="Affectations Workflow échues"
                columns={overdueColumns}
                rows={overdueAssignments}
                rowKey={(assignment) => assignment.instanceId}
                emptyTitle="Aucune échéance dépassée"
                emptyDescription="Aucune affectation courante échue avec transition disponible n’a été retournée."
              />
            )}
          </section>

          {selectedInstanceId && (
            <SurfaceCard title="Détail de l’instance Workflow">
              {detailLoading && (
                <p className="loading-note" role="status">Chargement de l’instance…</p>
              )}
              {detailError && (
                <AlertMessage title="Instance indisponible" requestId={detailError.requestId}>
                  {detailError.message}
                </AlertMessage>
              )}
              {instanceDetail && (
                <div className="section-stack">
                  <div className="form-grid form-grid--two">
                    <p><strong>Instance</strong><br /><Reference value={instanceDetail.id} /></p>
                    <p>
                      <strong>Définition</strong><br />
                      {definitionLabel(definitionsById.get(instanceDetail.definitionId))
                        || <Reference value={instanceDetail.definitionId} />}
                    </p>
                    <p><strong>Ressource</strong><br />{instanceDetail.subjectType} · <Reference value={instanceDetail.subjectId} /></p>
                    <p><strong>État courant</strong><br />{instanceDetail.state} · version {instanceDetail.version}</p>
                    <p><strong>Créé par</strong><br /><Reference value={instanceDetail.createdBy} /></p>
                    <p><strong>Créé le</strong><br />{formatDateTime(instanceDetail.createdAt)}</p>
                    <p><strong>Mis à jour le</strong><br />{formatDateTime(instanceDetail.updatedAt)}</p>
                    <p>
                      <strong>Responsable courant</strong><br />
                      <Reference value={instanceDetail.currentAssignment?.assigneeUserId} />
                    </p>
                    <p>
                      <strong>Échéance courante</strong><br />
                      {formatDateTime(instanceDetail.currentAssignment?.deadlineAt)}
                    </p>
                  </div>

                  <section className="section-stack" aria-labelledby="workflow-assignments-title">
                    <h3 id="workflow-assignments-title">Historique des affectations</h3>
                    <DataTable
                      caption="Historique des affectations Workflow"
                      columns={assignmentColumns}
                      rows={instanceDetail.assignments}
                      rowKey={(assignment) => assignment.id}
                      emptyTitle="Aucune affectation"
                      emptyDescription="Cette instance ne possède pas d’historique d’affectation."
                    />
                  </section>

                  <section className="section-stack" aria-labelledby="workflow-actions-title">
                    <h3 id="workflow-actions-title">Historique des transitions</h3>
                    <DataTable
                      caption="Historique des transitions Workflow"
                      columns={actionColumns}
                      rows={instanceDetail.actions}
                      rowKey={(action) => action.id}
                      emptyTitle="Aucune transition"
                      emptyDescription="Cette instance ne possède pas d’historique de transition."
                    />
                  </section>
                  {canTransitionWorkflow && (() => {
                    const definition = definitionsById.get(instanceDetail.definitionId);
                    const transitions = (definition?.transitions || []).filter((transition) => (
                      transition.fromState === instanceDetail.state
                      && hasPermission(user, transition.requiredPermission)
                      && (!transition.requiresDifferentActor || instanceDetail.createdBy !== user.id)
                      && (!instanceDetail.currentAssignment
                        || instanceDetail.currentAssignment.assigneeUserId === user.id)
                    ));
                    return transitions.length ? (
                      <WorkflowTransitionForm api={api} instance={instanceDetail}
                        transitions={transitions} onRefresh={() => setRefreshKey((value) => value + 1)}
                        onSaved={() => {
                          setTransitionNotice("La transition a été acceptée par l’API.");
                          setRefreshKey((value) => value + 1);
                        }} />
                    ) : null;
                  })()}
                  {(canAssignWorkflow || (canDelegateWorkflow && instanceDetail.currentAssignment)) && (
                    <div className="form-actions">
                      {canAssignWorkflow && <Button type="button" variant="secondary" onClick={() => setActiveForm(activeForm === "assign" ? "" : "assign")}>Affecter ou réaffecter</Button>}
                      {canDelegateWorkflow && instanceDetail.currentAssignment && <Button type="button" variant="secondary" onClick={() => setActiveForm(activeForm === "delegate" ? "" : "delegate")}>Déléguer</Button>}
                    </div>
                  )}
                  {activeForm === "assign" && canAssignWorkflow && <WorkflowAssignmentForm api={api} instance={instanceDetail} onCancel={() => setActiveForm("")} onSaved={() => { setActiveForm(""); setRefreshKey((value) => value + 1); setTransitionNotice("L’affectation a été enregistrée."); }} />}
                  {activeForm === "delegate" && canDelegateWorkflow && <WorkflowAssignmentForm api={api} instance={instanceDetail} delegated onCancel={() => setActiveForm("")} onSaved={() => { setActiveForm(""); setRefreshKey((value) => value + 1); setTransitionNotice("La délégation a été enregistrée."); }} />}
                </div>
              )}
            </SurfaceCard>
          )}
        </>
      )}
    </div>
  );
}
