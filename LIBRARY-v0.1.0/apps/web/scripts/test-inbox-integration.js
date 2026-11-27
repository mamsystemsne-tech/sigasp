import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth/password.js";

const appUrl = new URL(process.env.APP_URL ?? "");
if (appUrl.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname)) {
  throw new Error("Inbox integration tests require a loopback APP_URL.");
}
if (
  !process.env.AUTH_SECRET
  || Buffer.byteLength(process.env.AUTH_SECRET, "utf8") < 32
  || process.env.AUTH_SECRET === "replace-with-a-random-secret-of-at-least-32-bytes"
) {
  throw new Error("Inbox integration tests require a non-placeholder AUTH_SECRET of at least 32 bytes.");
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
      email: `inbox-${label}-${suffix}@example.invalid`,
      name: `Temporary inbox ${label}`,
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

  assert.equal((await fetch(`${baseUrl}/api/messages`)).status, 401);
  const forbiddenOrigin = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders(sender.token) },
    body: JSON.stringify({}),
  });
  assert.equal(forbiddenOrigin.status, 403);

  const invalidFolder = await fetch(`${baseUrl}/api/messages?folder=archive`, {
    headers: authHeaders(sender.token),
  });
  assert.equal(invalidFolder.status, 400);

  const invalidMessage = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(sender.token) },
    body: JSON.stringify({ recipientId: recipient.user.id, subject: " ", body: "Message" }),
  });
  assert.equal(invalidMessage.status, 400);

  const selfMessage = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(sender.token) },
    body: JSON.stringify({ recipientId: sender.user.id, subject: "Self", body: "Not allowed" }),
  });
  assert.equal(selfMessage.status, 400);

  const unknownRecipient = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(sender.token) },
    body: JSON.stringify({ recipientId: "unknown", subject: "Unknown", body: "Not delivered" }),
  });
  assert.equal(unknownRecipient.status, 404);

  const createResponse = await fetch(`${baseUrl}/api/messages`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(sender.token) },
    body: JSON.stringify({
      recipientId: recipient.user.id,
      subject: "Temporary inbox integration",
      body: "Message content for the recipient.",
    }),
  });
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();
  assert.equal(created.senderId, sender.user.id);
  assert.equal(created.recipientId, recipient.user.id);
  assert.equal(created.readAt, null);

  const recipientInboxResponse = await fetch(`${baseUrl}/api/messages?folder=inbox`, {
    headers: authHeaders(recipient.token),
  });
  const recipientInbox = await recipientInboxResponse.json();
  assert.equal(recipientInbox.items.length, 1);
  assert.equal(recipientInbox.items[0].id, created.id);
  assert.equal(recipientInbox.unreadCount, 1);

  const senderInboxResponse = await fetch(`${baseUrl}/api/messages?folder=inbox`, {
    headers: authHeaders(sender.token),
  });
  assert.equal((await senderInboxResponse.json()).items.length, 0);

  const senderSentResponse = await fetch(`${baseUrl}/api/messages?folder=sent`, {
    headers: authHeaders(sender.token),
  });
  const senderSent = await senderSentResponse.json();
  assert.equal(senderSent.items.length, 1);
  assert.equal(senderSent.items[0].id, created.id);

  const unrelatedDetail = await fetch(`${baseUrl}/api/messages/${created.id}`, {
    headers: authHeaders(unrelated.token),
  });
  assert.equal(unrelatedDetail.status, 404);

  const senderMarkRead = await fetch(`${baseUrl}/api/messages/${created.id}/read`, {
    method: "PATCH",
    headers: { origin: baseUrl, ...authHeaders(sender.token) },
  });
  assert.equal(senderMarkRead.status, 404);

  const recipientDetail = await fetch(`${baseUrl}/api/messages/${created.id}`, {
    headers: authHeaders(recipient.token),
  });
  assert.equal((await recipientDetail.json()).sender.name, sender.user.name);

  const markRead = await fetch(`${baseUrl}/api/messages/${created.id}/read`, {
    method: "PATCH",
    headers: { origin: baseUrl, ...authHeaders(recipient.token) },
  });
  assert.equal(markRead.status, 200);
  const updated = await markRead.json();
  assert.ok(updated.readAt);

  const readAgain = await fetch(`${baseUrl}/api/messages/${created.id}/read`, {
    method: "PATCH",
    headers: { origin: baseUrl, ...authHeaders(recipient.token) },
  });
  assert.equal(readAgain.status, 200);
  assert.equal((await readAgain.json()).readAt, updated.readAt);

  const inboxAfterRead = await fetch(`${baseUrl}/api/messages?folder=inbox`, {
    headers: authHeaders(recipient.token),
  });
  assert.equal((await inboxAfterRead.json()).unreadCount, 0);

  console.info("PASS: authenticated inbox/sent, message privacy, recipient-only read status, validation, and account isolation.");
} finally {
  if (users.length) await prisma.user.deleteMany({ where: { id: { in: users } } });
  if (sessions.length) await prisma.session.deleteMany({ where: { tokenHash: { in: sessions } } });
  await prisma.$disconnect();
}
