"use client";

import { useEffect, useMemo, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { DataTable } from "../ui/DataTable.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField, TextAreaField } from "../ui/form-fields.jsx";

const commands = [
  ["stock.movement.record", "Mouvement de stock", "stock:create"],
  ["procurement.request.create", "Demande d’achat", "procurement:requests:create"],
  ["finance.payment.create", "Paiement Finance", "finance:payments:create"],
];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function newUuid() {
  return globalThis.crypto?.randomUUID?.() || "";
}

function makeTemplate(device, commandType) {
  const sequence = Number(device?.lastReservedSequence || 0) + 1;
  return JSON.stringify({
    batchId: newUuid(),
    deviceId: device?.id || "",
    clientVersion: device?.clientVersion || "",
    operations: [{
      operationId: newUuid(),
      sequence,
      commandType,
      payload: {},
    }],
  }, null, 2);
}

function parseBatch(source, device, permissions) {
  let batch;
  try { batch = JSON.parse(source); } catch { throw new Error("Le lot doit être un JSON valide."); }
  if (!batch || typeof batch !== "object" || Array.isArray(batch)) throw new Error("Le lot doit être un objet JSON.");
  if (!uuidPattern.test(batch.batchId || "")) throw new Error("batchId doit être un UUID valide.");
  if (batch.deviceId !== device.id) throw new Error("deviceId doit correspondre au terminal personnel sélectionné.");
  if (typeof batch.clientVersion !== "string" || !batch.clientVersion.trim() || batch.clientVersion.length > 50) {
    throw new Error("clientVersion doit contenir entre 1 et 50 caractères.");
  }
  if (!Array.isArray(batch.operations) || batch.operations.length < 1 || batch.operations.length > 100) {
    throw new Error("Le lot doit contenir de 1 à 100 opérations.");
  }
  const availableCommands = new Set(commands.map(([type]) => type));
  const permittedCommands = new Set(commands.filter(([, , permission]) => (
    Array.isArray(permissions) && permissions.includes(permission)
  )).map(([type]) => type));
  const firstSequence = Number(device.lastReservedSequence || 0) + 1;
  const operationIds = new Set();
  batch.operations.forEach((operation, index) => {
    if (!operation || typeof operation !== "object" || Array.isArray(operation)) throw new Error(`Opération ${index + 1} invalide.`);
    if (!uuidPattern.test(operation.operationId || "") || operationIds.has(operation.operationId)) {
      throw new Error(`L’opération ${index + 1} doit avoir un UUID unique.`);
    }
    operationIds.add(operation.operationId);
    if (!Number.isSafeInteger(operation.sequence) || operation.sequence !== firstSequence + index) {
      throw new Error(`Les séquences doivent être contiguës à partir de ${firstSequence}.`);
    }
    if (!availableCommands.has(operation.commandType)) throw new Error(`Commande non prise en charge : ${operation.commandType}.`);
    if (!permittedCommands.has(operation.commandType)) throw new Error(`Permission métier manquante pour ${operation.commandType}.`);
    if (!operation.payload || typeof operation.payload !== "object" || Array.isArray(operation.payload)) {
      throw new Error(`payload de l’opération ${index + 1} doit être un objet JSON.`);
    }
    if (operation.payload.idempotencyKey !== undefined && operation.payload.idempotencyKey !== operation.operationId) {
      throw new Error(`idempotencyKey doit correspondre à operationId pour l’opération ${index + 1}.`);
    }
  });
  return batch;
}

function summarizeResult(result) {
  const value = result.result?.value;
  return result.result?.message || result.result?.errorCode || value?.id || value?.status || "Résultat détaillé dans l’outbox";
}

export function OfflineBatchSyncForm({ api, devices, user, onSynced }) {
  const eligibleDevices = useMemo(() => (devices || []).filter((device) => (
    device.userId === user?.id && !device.revokedAt
  )), [devices, user?.id]);
  const permittedCommands = commands.filter(([, , permission]) => (
    Array.isArray(user?.permissions) && user.permissions.includes(permission)
  ));
  const [deviceId, setDeviceId] = useState(eligibleDevices[0]?.id || "");
  const [source, setSource] = useState("");
  const [submittedBatch, setSubmittedBatch] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const device = eligibleDevices.find((item) => item.id === deviceId);

  useEffect(() => {
    if (!submittedBatch && !eligibleDevices.some((item) => item.id === deviceId)) {
      setDeviceId(eligibleDevices[0]?.id || "");
    }
  }, [deviceId, eligibleDevices, submittedBatch]);

  function createTemplate(targetId = deviceId) {
    const target = eligibleDevices.find((item) => item.id === targetId);
    if (!target || !permittedCommands.length) return;
    setDeviceId(target.id);
    setSource(makeTemplate(target, permittedCommands[0][0]));
    setSubmittedBatch(null);
    setResult(null);
    setError(null);
  }

  async function send(batch) {
    setBusy(true);
    setError(null);
    try {
      const response = await api.syncOfflineBatch(batch);
      setResult(response);
      await onSynced?.();
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!device || busy) return;
    setError(null);
    try {
      const batch = submittedBatch || parseBatch(source, device, user?.permissions);
      setSubmittedBatch(batch);
      await send(batch);
    } catch (validationError) {
      setError({ message: validationError.message });
    }
  }

  const resultColumns = [
    { key: "sequence", label: "Séquence" },
    { key: "operationId", label: "Opération", render: (item) => <code>{item.operationId}</code> },
    { key: "status", label: "État" },
    { key: "summary", label: "Résumé", render: summarizeResult },
  ];

  return (
    <LibraryFormPanel id="offline-batch-sync" title="Synchroniser un lot"
      description="Importez un lot JSON produit par le terminal. L’API revalide chaque commande, chaque permission, l’ordre des séquences et l’idempotence.">
      {!eligibleDevices.length ? (
        <EmptyState title="Aucun terminal personnel actif" description="Seul le propriétaire peut synchroniser un terminal; les terminaux révoqués sont exclus." />
      ) : !permittedCommands.length ? (
        <AlertMessage title="Permission métier requise">Votre compte ne dispose d’aucune permission d’écriture pour les commandes Offline actuellement prises en charge.</AlertMessage>
      ) : (
        <div className="section-stack">
          <form className="field-stack" onSubmit={submit}>
            <SelectField id="offline-sync-device" label="Terminal personnel" value={deviceId}
              disabled={Boolean(submittedBatch)} onChange={(event) => { setDeviceId(event.target.value); setSource(""); setResult(null); }} required>
              {eligibleDevices.map((item) => <option key={item.id} value={item.id}>{item.name} · prochaine séquence {Number(item.lastReservedSequence || 0) + 1}</option>)}
            </SelectField>
            {error && <AlertMessage title={submittedBatch ? "Lot non confirmé" : "Lot invalide"} requestId={error.requestId}>{error.message}</AlertMessage>}
            <TextAreaField id="offline-sync-json" label="Lot JSON"
              hint="1 à 100 opérations contiguës. Chaque payload doit suivre le contrat de sa commande; n’incluez pas un idempotencyKey différent de operationId. Le brouillon reste en mémoire dans cet écran."
              value={source} disabled={Boolean(submittedBatch) || busy} rows={16} spellCheck={false}
              onChange={(event) => { setSource(event.target.value); setError(null); }} required />
            <div className="button-row">
              <Button type="button" variant="secondary" disabled={busy || Boolean(submittedBatch)} onClick={() => createTemplate()}>
                Générer un gabarit
              </Button>
              <Button type="submit" disabled={busy || !source || !device}>
                {busy ? "Synchronisation…" : submittedBatch ? "Reprendre exactement ce lot" : "Synchroniser le lot"}
              </Button>
            </div>
          </form>
          {submittedBatch && result?.status === "completed" && (
            <Button type="button" variant="secondary" disabled={busy} onClick={() => createTemplate()}>
              Préparer un nouveau lot
            </Button>
          )}
          {submittedBatch && result && (
            <div className="section-stack">
              <h4>Résultat du lot · {result.status} · {result.processed}/{result.results.length} terminales</h4>
              <DataTable caption="Résultats des opérations synchronisées" columns={resultColumns}
                rows={result.results} rowKey={(item) => item.operationId} emptyTitle="Aucun résultat d’opération" />
              {result.status === "processing" && <p role="status">Relancez exactement le même lot pour reprendre les opérations encore en attente.</p>}
            </div>
          )}
          {!source && !submittedBatch && (
            <p className="field-hint">Commandes disponibles selon vos permissions : {permittedCommands.map(([, label]) => label).join(", ")}.</p>
          )}
        </div>
      )}
    </LibraryFormPanel>
  );
}
