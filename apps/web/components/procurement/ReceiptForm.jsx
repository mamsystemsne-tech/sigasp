"use client";

import { useState } from "react";
import { ApiNetworkError } from "../../lib/api-client.js";
import { describeApiError } from "../../lib/api-errors.js";
import { buildReceiptPayload } from "../../lib/receipt-validation.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextAreaField, TextField } from "../ui/form-fields.jsx";
import { LotSelector } from "./LotSelector.jsx";

function isUncertainOutcome(error) {
  return error instanceof ApiNetworkError
    || (Number.isInteger(error?.status) && error.status >= 500);
}

function makeIdempotencyKey() {
  if (typeof globalThis.crypto?.randomUUID !== "function") {
    throw new Error("Un navigateur compatible avec crypto.randomUUID est requis.");
  }
  return globalThis.crypto.randomUUID();
}

export function ReceiptForm({
  api,
  order,
  locations,
  locationsError,
  loadingLocations,
  hasMoreLocations,
  loadingMoreLocations,
  onLoadMoreLocations,
  onSubmit,
}) {
  const [receiptNumber, setReceiptNumber] = useState("");
  const [receivedOn, setReceivedOn] = useState("");
  const [notes, setNotes] = useState("");
  const [quantities, setQuantities] = useState({});
  const [locationIds, setLocationIds] = useState({});
  const [lotIds, setLotIds] = useState({});
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [pendingPayload, setPendingPayload] = useState(null);

  const outcomeUnknown = Boolean(pendingPayload);
  const hasStockLines = order.lines.some((line) => line.productId);
  const fieldsDisabled = submitting || outcomeUnknown;

  function updateLineValue(setter, lineId, value) {
    setter((current) => ({ ...current, [lineId]: value }));
    setError(null);
    setSuccess(null);
  }

  async function submitPayload(payload) {
    setSubmitting(true);
    setError(null);
    try {
      const result = await onSubmit(payload);
      setSuccess(result);
      setPendingPayload(null);
      setReceiptNumber("");
      setReceivedOn("");
      setNotes("");
      setQuantities({});
      setLocationIds({});
      setLotIds({});
      setConfirmed(false);
    } catch (requestError) {
      setError(describeApiError(requestError));
      if (isUncertainOutcome(requestError)) setPendingPayload(payload);
      else setPendingPayload(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (outcomeUnknown) {
      await submitPayload(pendingPayload);
      return;
    }
    if (!confirmed) {
      setError({ message: "Confirmez l’enregistrement avant de continuer." });
      return;
    }

    try {
      const payload = buildReceiptPayload({
        order,
        receiptNumber,
        receivedOn,
        notes,
        quantities,
        locationIds,
        lotIds,
        locations,
        idempotencyKey: makeIdempotencyKey(),
      });
      await submitPayload(payload);
    } catch (validationError) {
      setError(describeApiError(validationError));
    }
  }

  return (
    <form className="receipt-form field-stack" onSubmit={handleSubmit}>
      <div className="form-grid form-grid--two">
        <TextField
          id="receipt-number"
          label="Référence de réception"
          value={receiptNumber}
          onChange={(event) => setReceiptNumber(event.target.value)}
          required
          maxLength={100}
          disabled={fieldsDisabled}
        />
        <TextField
          id="received-on"
          label="Date de réception"
          type="date"
          value={receivedOn}
          onChange={(event) => setReceivedOn(event.target.value)}
          required
          disabled={fieldsDisabled}
        />
      </div>

      <TextAreaField
        id="receipt-notes"
        label="Notes"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        maxLength={2000}
        disabled={fieldsDisabled}
      />

      {hasStockLines && (
        <div className="field-stack">
          <div>
            <p className="eyebrow">Traçabilité Stock</p>
            <p className="field-hint">
              Toute ligne liée à un produit exige un emplacement physique.
              Un lot existant est requis si le produit est suivi par lot.
            </p>
          </div>
          {locationsError && (
            <AlertMessage title="Emplacements indisponibles" requestId={locationsError.requestId}>
              {locationsError.message}
            </AlertMessage>
          )}
          {!locationsError && !loadingLocations && locations.length === 0 && (
            <AlertMessage variant="warning" title="Aucun emplacement utilisable">
              Créez ou activez un emplacement physique avant de recevoir une
              ligne stockable.
            </AlertMessage>
          )}
        </div>
      )}

      <div className="receipt-lines">
        {order.lines.map((line) => (
          <fieldset className="receipt-line" key={line.id}>
            <legend>Ligne {line.lineNumber}</legend>
            <div className="receipt-line-heading">
              <strong>{line.description}</strong>
              <span>{line.quantity} {line.unit} commandé(s)</span>
            </div>
            {!line.productId && (
              <p className="field-hint">
                Ligne sans produit stockable : aucun mouvement Stock ne sera créé.
              </p>
            )}
            <div className="form-grid form-grid--two">
              <TextField
                id={`quantity-${line.id}`}
                label={`Quantité reçue · ligne ${line.lineNumber}`}
                inputMode="decimal"
                placeholder="0"
                value={quantities[line.id] || ""}
                onChange={(event) => updateLineValue(setQuantities, line.id, event.target.value)}
                maxLength={19}
                disabled={fieldsDisabled}
              />
              {line.productId && (
                <SelectField
                  id={`location-${line.id}`}
                  label="Emplacement physique"
                  value={locationIds[line.id] || ""}
                  onChange={(event) => updateLineValue(setLocationIds, line.id, event.target.value)}
                  disabled={fieldsDisabled || loadingLocations || locations.length === 0}
                >
                  <option value="">Choisir un emplacement</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.warehouse_code} · {location.code} — {location.name}
                    </option>
                  ))}
                </SelectField>
              )}
            </div>
            {line.productId && (
              <>
                {hasMoreLocations && (
                  <Button
                    variant="quiet"
                    disabled={fieldsDisabled || loadingMoreLocations}
                    onClick={onLoadMoreLocations}
                  >
                    {loadingMoreLocations ? "Chargement…" : "Charger d’autres emplacements"}
                  </Button>
                )}
                <LotSelector
                  key={line.id}
                  api={api}
                  fieldId={`lot-${line.id}`}
                  productId={line.productId}
                  value={lotIds[line.id] || ""}
                  onChange={(value) => updateLineValue(setLotIds, line.id, value)}
                  disabled={fieldsDisabled}
                />
              </>
            )}
          </fieldset>
        ))}
      </div>

      <AlertMessage variant="warning" title="Réception irréversible">
        Une réception validée crée les mouvements Stock et les audits dans la
        même transaction. Les quantités cumulées sont contrôlées par le serveur;
        les corrections ne se font pas par suppression dans l’interface.
      </AlertMessage>

      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          disabled={fieldsDisabled}
        />
        Je confirme les quantités, emplacements et lots saisis.
      </label>

      {error && (
        <AlertMessage title={outcomeUnknown ? "Résultat à confirmer" : "Réception non enregistrée"} requestId={error.requestId}>
          {outcomeUnknown
            ? `${error.message} Réessayez sans modifier le formulaire : la même clé d’idempotence sera réutilisée.`
            : error.message}
        </AlertMessage>
      )}
      {success && (
        <AlertMessage variant="success" title="Réception enregistrée">
          {success.receiptNumber} · {success.lines.filter((line) => line.stockEntryId).length}
          {" "}mouvement(s) Stock créé(s).
        </AlertMessage>
      )}

      <Button
        type="submit"
        disabled={submitting || (outcomeUnknown && !pendingPayload)}
      >
        {submitting
          ? "Enregistrement…"
          : outcomeUnknown
            ? "Réessayer la même demande"
            : "Enregistrer la réception"}
      </Button>
    </form>
  );
}
