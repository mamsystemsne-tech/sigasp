import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { invoiceCreateSchema, invoicePaginationSchema, invoicePatchSchema } from "./lib/invoices/validation.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("invoice validation constrains amounts, line items, status, and pagination", () => {
  assert.equal(invoicePaginationSchema.safeParse({ status: "paid", limit: "30", offset: "0" }).success, true);
  assert.equal(invoicePaginationSchema.safeParse({ status: "unknown" }).success, false);
  assert.equal(invoiceCreateSchema.safeParse({ number: "INV-1", client: "Acme", amount: 12.5 }).success, true);
  assert.equal(invoiceCreateSchema.safeParse({ number: "INV-1", client: "Acme", amount: -1 }).success, false);
  assert.equal(invoiceCreateSchema.safeParse({ number: "INV-1", client: "Acme" }).success, false);
  assert.equal(invoiceCreateSchema.safeParse({ number: "INV-1", client: "Acme", lineItems: [{ description: "Service", quantity: 0, unitPrice: 5 }] }).success, false);
  assert.equal(invoiceCreateSchema.safeParse({ number: "INV-1", client: "Acme", amount: 10, billFromEmail: "not-an-email" }).success, false);
  assert.equal(invoicePatchSchema.safeParse({ status: "paid" }).success, true);
  assert.equal(invoicePatchSchema.safeParse({ ownerId: "another-user" }).success, false);
  assert.equal(invoicePatchSchema.safeParse({}).success, false);
});

test("invoice monetary inputs reject fractions of a cent", () => {
  assert.equal(invoiceCreateSchema.safeParse({ number: "INV-1", client: "Acme", amount: 10.01 }).success, true);
  assert.equal(invoiceCreateSchema.safeParse({ number: "INV-1", client: "Acme", amount: 10.001 }).success, false);
  assert.equal(invoiceCreateSchema.safeParse({
    number: "INV-1",
    client: "Acme",
    lineItems: [{ description: "Service", quantity: 1, unitPrice: 10.001 }],
  }).success, false);
  assert.equal(invoiceCreateSchema.safeParse({
    number: "INV-1",
    client: "Acme",
    lineItems: [{ description: "Service", quantity: 1, unitPrice: 10 }],
    taxAmount: 0.001,
  }).success, false);
});

test("invoice schema and migration persist owner-scoped, decimal invoice records", async () => {
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  const migration = await readFile(path.join(root, "prisma/migrations/20261019220000_invoices/migration.sql"), "utf8");
  assert.match(schema, /model Invoice/);
  assert.match(schema, /amount\s+Decimal\s+@db\.Decimal\(12,\s*2\)/);
  assert.match(schema, /lineItems\s+Json\?\s+@map\("line_items"\)\s+@db\.JsonB/);
  assert.match(schema, /@@unique\(\[ownerId,\s*number\]\)/);
  assert.match(migration, /FOREIGN KEY \("owner_id"\) REFERENCES "users"\("id"\)\s+ON DELETE CASCADE/);
  assert.match(migration, /UNIQUE INDEX "invoices_owner_id_number_key"/);
});

test("invoice endpoints require a session and scope reads and mutations to the owner", async () => {
  const collection = await readFile(path.join(root, "app/api/invoices/route.js"), "utf8");
  const detail = await readFile(path.join(root, "app/api/invoices/[id]/route.js"), "utf8");
  assert.match(collection, /getRequestSessionUser/);
  assert.match(collection, /ownerId: user\.id/);
  assert.match(collection, /hasTrustedOrigin/);
  assert.match(collection, /calculateInvoice/);
  assert.match(detail, /ownerId: user\.id/);
  assert.match(detail, /hasTrustedOrigin/);
});

test("invoice pages follow Gull references and activate the protected navigation", async () => {
  const list = await readFile(path.join(root, "app/(protected)/invoice/page.js"), "utf8");
  const detail = await readFile(path.join(root, "app/(protected)/invoice/[id]/page.js"), "utf8");
  const form = await readFile(path.join(root, "components/invoices/InvoiceCreatePage.jsx"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/invoice.html"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const styles = await readFile(path.join(root, "app/globals.css"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  assert.match(list, /InvoiceListPage/);
  assert.match(detail, /InvoiceDetailPage/);
  assert.match(form, /Ajouter un article/);
  assert.match(source, /Print Invoice/);
  assert.match(source, /Bill From/);
  assert.match(styles, /#print-area, #print-area \*/);
  assert.match(shell, /label: "Factures", href: "\/invoice", icon: FileText, migrated: true/);
  for (const route of ["/invoice", "/invoice/[id]"]) {
    assert.equal(matrix.routes.find((item) => item.source_route === route).target_reference !== null, true);
  }
});
