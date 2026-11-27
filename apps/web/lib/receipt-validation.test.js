import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReceiptPayload } from "./receipt-validation.js";

const order = {
  lines: [
    { id: "line-stock", lineNumber: 1, productId: "product-1" },
    { id: "line-service", lineNumber: 2, productId: null },
  ],
};

const locations = [{
  id: "location-1",
  is_active: true,
  is_virtual: false,
}];

function baseInput(overrides = {}) {
  return {
    order,
    receiptNumber: "REC-001",
    receivedOn: "2026-11-21",
    notes: "",
    quantities: { "line-stock": "2" },
    locationIds: { "line-stock": "location-1" },
    lotIds: {},
    locations,
    idempotencyKey: "request-key",
    ...overrides,
  };
}

test("receipt payload preserves decimal strings and submits only populated lines", () => {
  const payload = buildReceiptPayload(baseInput({
    quantities: { "line-stock": "2", "line-service": "1.250" },
  }));

  assert.equal(payload.lines.length, 2);
  assert.equal(payload.lines[0].quantityReceived, "2");
  assert.equal(payload.lines[0].locationId, "location-1");
  assert.equal(payload.lines[1].quantityReceived, "1.250");
  assert.equal(payload.lines[1].locationId, undefined);
});

test("stock quantities must be whole and use an active physical location", () => {
  assert.throws(
    () => buildReceiptPayload(baseInput({
      quantities: { "line-stock": "1.5" },
    })),
    /doit être entière/,
  );
  assert.throws(
    () => buildReceiptPayload(baseInput({
      locationIds: { "line-stock": "virtual-location" },
    })),
    /emplacement physique actif/,
  );
});

test("receipt validation rejects empty, zero, excessive, and invalid-date values", () => {
  assert.throws(
    () => buildReceiptPayload(baseInput({ quantities: {} })),
    /au moins une ligne/,
  );
  assert.throws(
    () => buildReceiptPayload(baseInput({
      quantities: { "line-stock": "0.000" },
    })),
    /Quantité invalide/,
  );
  assert.throws(
    () => buildReceiptPayload(baseInput({
      quantities: { "line-stock": "2147483648" },
    })),
    /dépasse la limite/,
  );
  assert.throws(
    () => buildReceiptPayload(baseInput({ receivedOn: "2026-02-30" })),
    /date de réception/,
  );
});
