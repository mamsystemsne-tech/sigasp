import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const page = await readFile(new URL("./app/(protected)/dashboard/v2/page.js", import.meta.url), "utf8");
const service = await readFile(new URL("./lib/contacts/dashboard-contacts.js", import.meta.url), "utf8");
const panel = await readFile(new URL("./components/dashboard/DashboardContactsPanel.jsx", import.meta.url), "utf8");

test("Dashboard V2 renders the contacts panel from the authenticated server service", () => {
  assert.match(page, /getOwnedDashboardContacts\(\)/);
  assert.match(page, /<Panel title="Contacts">\s*<DashboardContactsPanel initialContacts=\{contacts\}/);
  assert.doesNotMatch(page, /Panel title="Mutual Friends"/);
});

test("dashboard contact query is owner scoped, bounded, and selects display fields only", () => {
  assert.match(service, /where:\s*\{ ownerId: user\.id \}/);
  assert.match(service, /take: limit/);
  assert.match(service, /select:\s*\{ id: true, name: true, email: true, status: true \}/);
  assert.match(service, /if \(!user\) return \[\]/);
});

test("contact panel uses the authenticated search endpoint and avoids Gull social claims", () => {
  assert.match(panel, /fetch\(`\/api\/contacts\?/);
  assert.match(panel, /contacts\/\$\{contact\.id\}/);
  assert.match(panel, /Statut indiqué dans la fiche du contact/);
  assert.doesNotMatch(panel, /Invite Facebook|Invite Twitter|Mutual Friends/);
});
