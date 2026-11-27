import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth/password.js";

const appUrl = new URL(process.env.APP_URL ?? "");
if (appUrl.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname)) {
  throw new Error("Chat integration tests require a loopback APP_URL.");
}
if (
  !process.env.AUTH_SECRET
  || Buffer.byteLength(process.env.AUTH_SECRET, "utf8") < 32
  || process.env.AUTH_SECRET === "replace-with-a-random-secret-of-at-least-32-bytes"
) {
  throw new Error("Chat integration tests require a non-placeholder AUTH_SECRET of at least 32 bytes.");
}

const prisma = new PrismaClient();
const baseUrl = appUrl.origin;
const secret = process.env.AUTH_SECRET;
const suffix = randomUUID();
const users = [];
const sessions = [];
const authHeaders = (token) => ({ cookie: `library_session=${token}` });
const originHeaders = { origin: baseUrl, "content-type": "application/json" };
const hashToken = (token) => createHmac("sha256", secret).update(token).digest("hex");

async function makeUser(label, role = "USER") {
  const user = await prisma.user.create({
    data: {
      email: `chat-${label}-${suffix}@example.invalid`,
      name: `Temporary chat ${label}`,
      passwordHash: await hashPassword(randomBytes(32).toString("base64url")),
      role,
    },
  });
  users.push(user.id);
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  await prisma.session.create({
    data: { tokenHash, userId: user.id, expiresAt: new Date(Date.now() + 60_000) },
  });
  sessions.push(tokenHash);
  return { user, token };
}

try {
  const sender = await makeUser("sender");
  const recipient = await makeUser("recipient");
  const unrelated = await makeUser("admin-unrelated", "ADMIN");

  assert.equal((await fetch(`${baseUrl}/api/chat/contacts`)).status, 401);
  const contactsResponse = await fetch(`${baseUrl}/api/chat/contacts`, { headers: authHeaders(sender.token) });
  assert.equal(contactsResponse.status, 200);
  const contacts = await contactsResponse.json();
  assert.ok(contacts.items.some((contact) => contact.id === recipient.user.id));
  assert.ok(!contacts.items.some((contact) => contact.id === sender.user.id));
  assert.deepEqual(Object.keys(contacts.items[0]).sort(), ["id", "name"]);

  const invalidSearch = await fetch(`${baseUrl}/api/chat/contacts?search=${"x".repeat(101)}`, {
    headers: authHeaders(sender.token),
  });
  assert.equal(invalidSearch.status, 400);

  const forbiddenOrigin = await fetch(`${baseUrl}/api/chat/conversations/${recipient.user.id}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders(sender.token) },
    body: JSON.stringify({ body: "No origin" }),
  });
  assert.equal(forbiddenOrigin.status, 403);

  const invalidMessage = await fetch(`${baseUrl}/api/chat/conversations/${recipient.user.id}/messages`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(sender.token) },
    body: JSON.stringify({ body: " " }),
  });
  assert.equal(invalidMessage.status, 400);

  const firstResponse = await fetch(`${baseUrl}/api/chat/conversations/${recipient.user.id}/messages`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(sender.token) },
    body: JSON.stringify({ body: "Hello from sender" }),
  });
  assert.equal(firstResponse.status, 201);
  const first = await firstResponse.json();
  assert.equal(first.senderId, sender.user.id);
  assert.equal(first.recipientId, recipient.user.id);

  const replyResponse = await fetch(`${baseUrl}/api/chat/conversations/${sender.user.id}/messages`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(recipient.token) },
    body: JSON.stringify({ body: "Hello from recipient" }),
  });
  assert.equal(replyResponse.status, 201);

  const pageResponse = await fetch(`${baseUrl}/api/chat/conversations/${recipient.user.id}/messages?limit=1&offset=0`, {
    headers: authHeaders(sender.token),
  });
  assert.equal(pageResponse.status, 200);
  const page = await pageResponse.json();
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].body, "Hello from recipient");
  assert.equal(page.hasMore, true);

  const earlierResponse = await fetch(`${baseUrl}/api/chat/conversations/${recipient.user.id}/messages?limit=1&offset=1`, {
    headers: authHeaders(sender.token),
  });
  const earlier = await earlierResponse.json();
  assert.equal(earlier.items[0].body, "Hello from sender");
  assert.equal(earlier.hasMore, false);

  const recipientHistory = await fetch(`${baseUrl}/api/chat/conversations/${sender.user.id}/messages`, {
    headers: authHeaders(recipient.token),
  });
  assert.equal((await recipientHistory.json()).items.length, 2);

  const unrelatedHistory = await fetch(`${baseUrl}/api/chat/conversations/${sender.user.id}/messages`, {
    headers: authHeaders(unrelated.token),
  });
  assert.equal((await unrelatedHistory.json()).items.length, 0);

  const selfConversation = await fetch(`${baseUrl}/api/chat/conversations/${sender.user.id}/messages`, {
    headers: authHeaders(sender.token),
  });
  assert.equal(selfConversation.status, 404);
  const missingPeer = await fetch(`${baseUrl}/api/chat/conversations/not-a-member/messages`, {
    headers: authHeaders(sender.token),
  });
  assert.equal(missingPeer.status, 404);

  console.info("PASS: authenticated member listing, origin/body validation, direct chat, pagination, participant filtering, and account isolation.");
} finally {
  if (users.length) await prisma.user.deleteMany({ where: { id: { in: users } } });
  if (sessions.length) await prisma.session.deleteMany({ where: { tokenHash: { in: sessions } } });
  await prisma.$disconnect();
}
