import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth/password.js";

const appUrl = new URL(process.env.APP_URL ?? "");
if (appUrl.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname)) {
  throw new Error("Contacts integration tests require a loopback APP_URL.");
}
if (
  !process.env.AUTH_SECRET
  || Buffer.byteLength(process.env.AUTH_SECRET, "utf8") < 32
  || process.env.AUTH_SECRET === "replace-with-a-random-secret-of-at-least-32-bytes"
) {
  throw new Error("Contacts integration tests require a non-placeholder AUTH_SECRET of at least 32 bytes.");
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
      email: `contacts-${label}-${suffix}@example.invalid`,
      name: `Temporary contact ${label}`,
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
  const owner = await makeUser("owner");
  const otherOwner = await makeUser("admin", "ADMIN");

  assert.equal((await fetch(`${baseUrl}/api/contacts`)).status, 401);
  const forbiddenOrigin = await fetch(`${baseUrl}/api/contacts`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders(owner.token) },
    body: JSON.stringify({ name: "No origin" }),
  });
  assert.equal(forbiddenOrigin.status, 403);

  const invalidStatus = await fetch(`${baseUrl}/api/contacts?status=unknown`, {
    headers: authHeaders(owner.token),
  });
  assert.equal(invalidStatus.status, 400);

  const invalidContact = await fetch(`${baseUrl}/api/contacts`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(owner.token) },
    body: JSON.stringify({ name: " ", phone: "not supported" }),
  });
  assert.equal(invalidContact.status, 400);

  const create = async (token, payload) => fetch(`${baseUrl}/api/contacts`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  const firstResponse = await create(owner.token, {
    name: "  Ada Lovelace ",
    email: "ada@example.invalid",
    status: "online",
  });
  assert.equal(firstResponse.status, 201);
  const first = await firstResponse.json();
  assert.equal(first.ownerId, owner.user.id);
  assert.equal(first.name, "Ada Lovelace");
  assert.equal(first.status, "online");

  const secondResponse = await create(owner.token, { name: "Grace Hopper" });
  assert.equal(secondResponse.status, 201);
  assert.equal((await secondResponse.json()).status, "offline");

  const otherResponse = await create(otherOwner.token, { name: "Other owner's contact" });
  assert.equal(otherResponse.status, 201);
  const otherContact = await otherResponse.json();

  const ownDetailResponse = await fetch(`${baseUrl}/api/contacts/${first.id}`, {
    headers: authHeaders(owner.token),
  });
  assert.equal(ownDetailResponse.status, 200);
  assert.equal((await ownDetailResponse.json()).id, first.id);

  const otherDetailResponse = await fetch(`${baseUrl}/api/contacts/${otherContact.id}`, {
    headers: authHeaders(owner.token),
  });
  assert.equal(otherDetailResponse.status, 404);

  const adminCannotReadOwnerDetail = await fetch(`${baseUrl}/api/contacts/${first.id}`, {
    headers: authHeaders(otherOwner.token),
  });
  assert.equal(adminCannotReadOwnerDetail.status, 404);

  const unauthenticatedDetail = await fetch(`${baseUrl}/api/contacts/${first.id}`);
  assert.equal(unauthenticatedDetail.status, 401);

  const ownerListResponse = await fetch(`${baseUrl}/api/contacts`, {
    headers: authHeaders(owner.token),
  });
  const ownerList = await ownerListResponse.json();
  assert.equal(ownerList.items.length, 2);
  assert.deepEqual(ownerList.items.map((contact) => contact.name), ["Ada Lovelace", "Grace Hopper"]);

  const otherList = await (await fetch(`${baseUrl}/api/contacts`, {
    headers: authHeaders(otherOwner.token),
  })).json();
  assert.deepEqual(otherList.items.map((contact) => contact.name), ["Other owner's contact"]);

  const search = await (await fetch(`${baseUrl}/api/contacts?q=ada`, {
    headers: authHeaders(owner.token),
  })).json();
  assert.deepEqual(search.items.map((contact) => contact.id), [first.id]);

  const statusFilter = await (await fetch(`${baseUrl}/api/contacts?status=online`, {
    headers: authHeaders(owner.token),
  })).json();
  assert.deepEqual(statusFilter.items.map((contact) => contact.id), [first.id]);

  console.info("PASS: contact validation, trusted-origin creation, owner-scoped detail, searchable/filterable pagination, and account isolation.");
} finally {
  if (users.length) await prisma.user.deleteMany({ where: { id: { in: users } } });
  if (sessions.length) await prisma.session.deleteMany({ where: { tokenHash: { in: sessions } } });
  await prisma.$disconnect();
}
