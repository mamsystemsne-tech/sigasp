import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { contactCreateSchema, contactPaginationSchema } from "./lib/contacts/validation.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("contact validation constrains names, emails, statuses, and pagination", () => {
  assert.equal(contactPaginationSchema.parse({}).limit, 30);
  assert.equal(contactPaginationSchema.safeParse({ status: "unknown" }).success, false);
  assert.equal(contactPaginationSchema.safeParse({ limit: "101" }).success, false);
  assert.equal(contactCreateSchema.parse({ name: " Ada ", email: " ", status: "away" }).name, "Ada");
  assert.equal(contactCreateSchema.parse({ name: "Ada" }).status, "offline");
  assert.equal(contactCreateSchema.safeParse({ name: " ", email: "invalid" }).success, false);
  assert.equal(contactCreateSchema.safeParse({ name: "Ada", phone: "555" }).success, false);
});

test("contacts persist with owner isolation and database-enforced status values", async () => {
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  const migration = await readFile(path.join(root, "prisma/migrations/20261020002000_contacts/migration.sql"), "utf8");
  assert.match(schema, /model Contact\s*\{/);
  assert.match(schema, /contacts\s+Contact\[\]/);
  assert.match(schema, /owner\s+User\s+@relation\(fields: \[ownerId\], references: \[id\], onDelete: Cascade\)/);
  assert.match(migration, /CHECK \("status" IN \('online', 'offline', 'away'\)\)/);
  assert.match(migration, /FOREIGN KEY \("owner_id"\) REFERENCES "users"\("id"\)\s+ON DELETE CASCADE/);
});

test("contacts API requires a session and scopes listing to its owner", async () => {
  const route = await readFile(path.join(root, "app/api/contacts/route.js"), "utf8");
  assert.match(route, /getRequestSessionUser/);
  assert.match(route, /ownerId: user\.id/);
  assert.match(route, /contactCreateSchema/);
  assert.match(route, /contactPaginationSchema/);
  assert.match(route, /hasTrustedOrigin/);
  assert.match(route, /readJsonBody/);
});

test("contacts migration follows Gull contact list source and activates navigation", async () => {
  const page = await readFile(path.join(root, "app/(protected)/contacts/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/contacts/ContactsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/contact-list.html"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  assert.match(page, /ContactsPage/);
  assert.match(component, /\/api\/contacts/);
  assert.match(component, /Ajouter un contact/);
  assert.match(component, /Aucun contact ne correspond/);
  assert.match(shell, /label: "Contacts", href: "\/contacts", icon: Users, migrated: true/);
  assert.match(source, /Add Contact/);
  assert.match(source, /<th>Name<\/th>/);
  assert.match(component, /const \[items, setItems\] = useState\(\[\]\)/);
  const contacts = matrix.routes.find((route) => route.source_route === "/contacts");
  assert.equal(contacts.source_reference, "TEMPLATE/gull/html/src/contact-list.html");
  assert.equal(contacts.target_reference, "apps/web/app/(protected)/contacts/page.js");
});

test("Gull contact grid and detail map to real owner-scoped contacts without demo-only data", async () => {
  const detailPage = await readFile(path.join(root, "app/(protected)/contacts/[id]/page.js"), "utf8");
  const detailApi = await readFile(path.join(root, "app/api/contacts/[id]/route.js"), "utf8");
  const gridPage = await readFile(path.join(root, "components/contacts/ContactsGridPage.jsx"), "utf8");
  const listPage = await readFile(path.join(root, "components/contacts/ContactsPage.jsx"), "utf8");
  const detailSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/contact-detail.html"), "utf8");
  const gridSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/contact-page.html"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(detailPage, /getRequestSessionUser/);
  assert.match(detailPage, /ownerId: user\.id/);
  assert.match(detailPage, /notFound\(\)/);
  assert.match(detailApi, /ownerId: user\.id/);
  assert.match(gridPage, /\/api\/contacts/);
  assert.match(gridPage, /\/contacts\/\$\{contact\.id\}/);
  assert.match(listPage, /href="\/contacts\/grid"/);
  assert.match(detailPage, /contact\.email/);
  assert.match(detailPage, /contact\.status/);
  assert.doesNotMatch(detailPage + gridPage, /Genelia Deshmukh|Timothy Carlson|DieSachbearbeiter|followers|social/);
  assert.match(detailSource, /Contact Detail/);
  assert.match(detailSource, /Edit Contact/);
  assert.match(gridSource, /<h1>Grid<\/h1>/);

  const detail = matrix.routes.find((route) => route.source_route === "/contact-detail");
  const grid = matrix.routes.find((route) => route.source_route === "/contact-page");
  assert.equal(detail.source_reference, "TEMPLATE/gull/html/src/contact-detail.html");
  assert.equal(detail.target_reference, "apps/web/app/(protected)/contacts/[id]/page.js");
  assert.match(detail.status, /^migrated-owner-scoped-detail-partial$/);
  assert.match(detail.validation, /production-browser-owner-detail-responsive-6-widths-no-overflow-pass/);
  assert.equal(grid.source_reference, "TEMPLATE/gull/html/src/contact-page.html");
  assert.equal(grid.target_reference, "apps/web/app/(protected)/contacts/grid/page.js");
  assert.match(grid.status, /^migrated-owner-scoped-grid-partial$/);
  assert.match(grid.validation, /production-browser-create-list-grid-detail-responsive-6-widths-no-overflow-pass/);
});
