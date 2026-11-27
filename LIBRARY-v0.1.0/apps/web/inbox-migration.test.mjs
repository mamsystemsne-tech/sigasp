import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inboxFolderSchema, inboxMessageCreateSchema, inboxPaginationSchema } from "./lib/inbox/validation.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("inbox validation constrains folder, message fields, and pagination", () => {
  assert.equal(inboxFolderSchema.parse(undefined), "inbox");
  assert.equal(inboxFolderSchema.safeParse("archive").success, false);
  assert.equal(inboxPaginationSchema.safeParse({ folder: "sent", limit: "100", offset: "0" }).success, true);
  assert.equal(inboxPaginationSchema.safeParse({ folder: "inbox", limit: "101", offset: "0" }).success, false);
  assert.equal(inboxMessageCreateSchema.safeParse({ recipientId: "cuid", subject: " Subject ", body: " Body " }).data.subject, "Subject");
  assert.equal(inboxMessageCreateSchema.safeParse({ recipientId: "cuid", subject: " ", body: "Body" }).success, false);
  assert.equal(inboxMessageCreateSchema.safeParse({ recipientId: "cuid", subject: "Subject", body: " " }).success, false);
  assert.equal(inboxMessageCreateSchema.safeParse({ recipientId: "cuid", subject: "Subject", body: "x".repeat(20_001) }).success, false);
});

test("inbox messages are persisted per sender and recipient with cascaded deletion", async () => {
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  const migration = await readFile(path.join(root, "prisma/migrations/20261019213000_inbox_messages/migration.sql"), "utf8");
  assert.match(schema, /model InboxMessage/);
  assert.match(schema, /sender\s+User\s+@relation\("InboxMessageSender"/);
  assert.match(schema, /recipient\s+User\s+@relation\("InboxMessageRecipient"/);
  assert.match(migration, /FOREIGN KEY \("sender_id"\) REFERENCES "users"\("id"\)\s+ON DELETE CASCADE/);
  assert.match(migration, /FOREIGN KEY \("recipient_id"\) REFERENCES "users"\("id"\)\s+ON DELETE CASCADE/);
});

test("inbox API protects recipient and sender folders, details, and read mutations", async () => {
  const collection = await readFile(path.join(root, "app/api/messages/route.js"), "utf8");
  const detail = await readFile(path.join(root, "app/api/messages/[id]/route.js"), "utf8");
  const read = await readFile(path.join(root, "app/api/messages/[id]/read/route.js"), "utf8");
  assert.match(collection, /getRequestSessionUser/);
  assert.match(collection, /recipientId: user\.id/);
  assert.match(collection, /senderId: user\.id/);
  assert.match(collection, /hasTrustedOrigin/);
  assert.match(detail, /senderId: user\.id/);
  assert.match(detail, /recipientId: user\.id/);
  assert.match(read, /recipientId: user\.id/);
  assert.match(read, /hasTrustedOrigin/);
  assert.ok(read.includes("prisma.$transaction"));
});

test("inbox migration follows Gull and activates its protected route", async () => {
  const page = await readFile(path.join(root, "app/(protected)/inbox/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/inbox/InboxPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/inbox.html"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  assert.match(page, /InboxPage/);
  assert.match(component, /\/api\/messages/);
  assert.match(component, /Nouveau message/);
  assert.match(component, /Répondre/);
  assert.match(component, /whitespace-pre-wrap/);
  assert.match(shell, /label: "Boîte de réception", href: "\/inbox", icon: Bell, migrated: true/);
  assert.match(source, /inbox-secondary-sidebar-container/);
  assert.match(source, /EMAIL DETAILS/);
  const inbox = matrix.routes.find((route) => route.source_route === "/inbox");
  assert.equal(inbox.source_reference, "TEMPLATE/gull/html/src/inbox.html");
  assert.equal(inbox.target_reference, "apps/web/app/(protected)/inbox/page.js");
});
