const QUANTITY_PATTERN = /^\d{1,15}(\.\d{1,3})?$/;
const MAX_STOCK_QUANTITY = 2147483647n;

function isPositiveDecimal(value) {
  return value.replace(".", "").replace(/0/g, "").length > 0;
}

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function buildReceiptPayload({
  order,
  receiptNumber,
  receivedOn,
  notes,
  quantities,
  locationIds,
  lotIds,
  locations,
  idempotencyKey,
}) {
  const normalizedReceiptNumber = receiptNumber.trim();
  if (!normalizedReceiptNumber || normalizedReceiptNumber.length > 100) {
    throw new Error("Le numéro de réception est obligatoire (100 caractères maximum).");
  }
  if (!isCalendarDate(receivedOn)) {
    throw new Error("La date de réception doit être une date valide.");
  }
  if (notes.length > 2000) {
    throw new Error("Les notes ne peuvent pas dépasser 2 000 caractères.");
  }

  const lines = [];
  for (const line of order.lines) {
    const quantityReceived = (quantities[line.id] || "").trim();
    if (!quantityReceived) continue;

    if (!QUANTITY_PATTERN.test(quantityReceived) || !isPositiveDecimal(quantityReceived)) {
      throw new Error(`Quantité invalide pour la ligne ${line.lineNumber}.`);
    }

    const receiptLine = {
      purchaseOrderLineId: line.id,
      quantityReceived,
    };

    if (line.productId) {
      if (!/^\d+$/.test(quantityReceived)) {
        throw new Error(`La quantité de la ligne ${line.lineNumber} doit être entière pour le stock.`);
      }
      if (BigInt(quantityReceived) > MAX_STOCK_QUANTITY) {
        throw new Error(`La quantité de la ligne ${line.lineNumber} dépasse la limite autorisée.`);
      }

      const locationId = locationIds[line.id];
      const physicalLocation = locations.some((location) => (
        location.id === locationId
        && location.is_active
        && !location.is_virtual
      ));
      if (!physicalLocation) {
        throw new Error(`Choisissez un emplacement physique actif pour la ligne ${line.lineNumber}.`);
      }
      receiptLine.locationId = locationId;

      if (lotIds[line.id]) receiptLine.lotId = lotIds[line.id];
    }

    lines.push(receiptLine);
  }

  if (!lines.length) {
    throw new Error("Saisissez une quantité pour au moins une ligne de commande.");
  }

  if (typeof idempotencyKey !== "string" || !idempotencyKey.trim()) {
    throw new Error("Impossible de générer la clé d’idempotence de la réception.");
  }

  return {
    receiptNumber: normalizedReceiptNumber,
    receivedOn,
    idempotencyKey,
    notes: notes.trim(),
    lines,
  };
}
