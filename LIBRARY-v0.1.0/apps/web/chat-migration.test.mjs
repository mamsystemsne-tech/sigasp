import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chatContactSearchSchema, chatMessageSchema, chatPaginationSchema } from "./lib/chat/validation.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("chat validation constrains message content, search text, and pagination", () => {
  assert.equal(chatMessageSchema.safeParse({ body: "  Bonjour  " }).data.body, "Bonjour");
  assert.equal(chatMessageSchema.safeParse({ body: "  " }).success, false);
  assert.equal(chatMessageSchema.safeParse({ body: "x".repeat(4001) }).success, false);
  assert.equal(chatPaginationSchema.safeParse({ limit: "101", offset: "0" }).success, false);
  assert.equal(chatPaginationSchema.safeParse({ limit: "50", offset: "-1" }).success, false);
  assert.equal(chatContactSearchSchema.safeParse({ search: "x".repeat(101) }).success, false);
});

test("chat messages are persisted between active user accounts and cascade on deletion", async () => {
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  const migration = await readFile(path.join(root, "prisma/migrations/20261019210000_chat_messages/migration.sql"), "utf8");
  assert.match(schema, /model ChatMessage/);
  assert.match(schema, /sender\s+User\s+@relation\("ChatMessageSender"/);
  assert.match(schema, /recipient\s+User\s+@relation\("ChatMessageRecipient"/);
  assert.match(migration, /FOREIGN KEY \("sender_id"\) REFERENCES "users"\("id"\)\s+ON DELETE CASCADE/);
  assert.match(migration, /FOREIGN KEY \("recipient_id"\) REFERENCES "users"\("id"\)\s+ON DELETE CASCADE/);
});

test("chat API requires authentication, validates mutations, and filters history by both participants", async () => {
  const contacts = await readFile(path.join(root, "app/api/chat/contacts/route.js"), "utf8");
  const conversation = await readFile(path.join(root, "app/api/chat/conversations/[peerId]/messages/route.js"), "utf8");
  assert.match(contacts, /getRequestSessionUser/);
  assert.match(contacts, /select: \{ id: true, name: true \}/);
  assert.match(contacts, /isActive: true/);
  assert.match(conversation, /getRequestSessionUser/);
  assert.match(conversation, /hasTrustedOrigin/);
  assert.match(conversation, /readJsonBody/);
  assert.match(conversation, /senderId: user\.id, recipientId: peerId/);
  assert.match(conversation, /senderId: peerId, recipientId: user\.id/);
  assert.match(conversation, /status: 404/);
});

test("chat migration maps the Gull screen and enables the protected target route", async () => {
  const page = await readFile(path.join(root, "app/(protected)/chat/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/chat/ChatPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/chat.html"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  assert.match(page, /ChatPage/);
  assert.match(component, /\/api\/chat\/contacts/);
  assert.match(component, /\/api\/chat\/conversations/);
  assert.match(component, /Votre message/);
  assert.match(component, /textContent|whitespace-pre-wrap/);
  assert.match(component, /role="log"/);
  assert.match(component, /useLayoutEffect/);
  assert.match(component, /preservedScrollRef/);
  assert.match(component, /container\.scrollTop = container\.scrollHeight/);
  assert.match(component, /h-\[min\(70vh,720px\)\]/);
  assert.match(component, /min-h-0 flex-1 space-y-4 overflow-y-auto/);
  assert.match(shell, /label: "Messages", href: "\/chat", icon: MessageCircle, migrated: true/);
  assert.match(source, /chat-sidebar-container/);
  assert.match(source, /Type your message/);
  const chat = matrix.routes.find((route) => route.source_route === "/chat");
  assert.equal(chat.source_reference, "TEMPLATE/gull/html/src/chat.html");
  assert.equal(chat.target_reference, "apps/web/app/(protected)/chat/page.js");
});
