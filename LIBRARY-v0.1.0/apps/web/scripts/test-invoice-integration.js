import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth/password.js";

const appUrl = new URL(process.env.APP_URL ?? "");
if (appUrl.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname)) {
  throw new Error("Invoice integration tests require a loopback APP_URL.");
}
if (
  !process.env.AUTH_SECRET
  || Buffer.byteLength(process.env.AUTH_SECRET, "utf8") < 32
  || process.env.AUTH_SECRET === "replace-with-a-random-secret-of-at-least-32-bytes"
) {
  throw new Error("Invoice integration tests require a non-placeholder AUTH_SECRET of at least 32 bytes.");
}

const prisma = new PrismaClient();
const baseUrl = appUrl.origin;
const secret = process.env.AUTH_SECRET;
const suffix = randomUUID();
const users = [];
const sessions = [];
const hashToken = (token) => createHmac("sha256", secret).update(token).digest("hex");
const sessionHeaders = (token) => ({ cookie: `library_session=${token}` });
const mutationHeaders = (token) => ({ ...sessionHeaders(token), origin: baseUrl, "content-type": "application/json" });

async function makeUser(label, role = "USER") {
  const user = await prisma.user.create({
    data: {
      email: `invoice-${label}-${suffix}@example.invalid`,
      name: `Temporary invoice ${label}`,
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
  const other = await makeUser("admin", "ADMIN");
  const unrelated = await makeUser("unrelated");
  const number = `INV-${suffix.slice(0, 8)}`;

  assert.equal((await fetch(`${baseUrl}/api/invoices`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/invoices`, {
    method: "POST",
    headers: { ...sessionHeaders(owner.token), "content-type": "application/json" },
    body: JSON.stringify({}),
  })).status, 403);

  const invalidInvoice = await fetch(`${baseUrl}/api/invoices`, {
    method: "POST",
    headers: mutationHeaders(owner.token),
    body: JSON.stringify({ number, client: "Acme", amount: -1 }),
  });
  assert.equal(invalidInvoice.status, 400);

  const createdResponse = await fetch(`${baseUrl}/api/invoices`, {
    method: "POST",
    headers: mutationHeaders(owner.token),
    body: JSON.stringify({
      number,
      client: "Invoice integration client",
      lineItems: [
        { description: "Support", quantity: 2, unitPrice: 12.5 },
        { description: "Setup", quantity: 1, unitPrice: 7.25 },
      ],
      taxAmount: 3.55,
      status: "pending",
      issuedOn: "2026-10-19",
      billFromName: "Library Test",
    }),
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.equal(created.ownerId, owner.user.id);
  assert.equal(Number(created.subtotal), 32.25);
  assert.equal(Number(created.amount), 35.8);
  assert.equal(created.lineItems.length, 2);

  const duplicate = await fetch(`${baseUrl}/api/invoices`, {
    method: "POST",
    headers: mutationHeaders(owner.token),
    body: JSON.stringify({ number, client: "Duplicate", amount: 1 }),
  });
  assert.equal(duplicate.status, 409);

  const sameNumberForOtherOwner = await fetch(`${baseUrl}/api/invoices`, {
    method: "POST",
    headers: mutationHeaders(other.token),
    body: JSON.stringify({ number, client: "Different account", amount: 1, issuedOn: "2026-10-19" }),
  });
  assert.equal(sameNumberForOtherOwner.status, 201);

  const adminCannotReadOwnerInvoice = await fetch(`${baseUrl}/api/invoices/${created.id}`, {
    headers: sessionHeaders(other.token),
  });
  assert.equal(adminCannotReadOwnerInvoice.status, 404);

  const adminCannotUpdateOwnerInvoice = await fetch(`${baseUrl}/api/invoices/${created.id}`, {
    method: "PATCH",
    headers: mutationHeaders(other.token),
    body: JSON.stringify({ status: "paid" }),
  });
  assert.equal(adminCannotUpdateOwnerInvoice.status, 404);

  const ownerListResponse = await fetch(`${baseUrl}/api/invoices?q=integration&status=pending`, {
    headers: sessionHeaders(owner.token),
  });
  const ownerList = await ownerListResponse.json();
  assert.equal(ownerList.items.length, 1);
  assert.equal(ownerList.items[0].id, created.id);

  assert.equal((await fetch(`${baseUrl}/api/invoices/${created.id}`, {
    headers: sessionHeaders(unrelated.token),
  })).status, 404);

  const outsiderPatch = await fetch(`${baseUrl}/api/invoices/${created.id}`, {
    method: "PATCH",
    headers: mutationHeaders(unrelated.token),
    body: JSON.stringify({ status: "paid" }),
  });
  assert.equal(outsiderPatch.status, 404);

  const updatedResponse = await fetch(`${baseUrl}/api/invoices/${created.id}`, {
    method: "PATCH",
    headers: mutationHeaders(owner.token),
    body: JSON.stringify({ status: "paid" }),
  });
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).status, "paid");

  console.info("PASS: invoice creation, totals, duplicate handling, owner isolation, search, status updates, and validation.");
} finally {
  if (users.length) await prisma.user.deleteMany({ where: { id: { in: users } } });
  if (sessions.length) await prisma.session.deleteMany({ where: { tokenHash: { in: sessions } } });
  await prisma.$disconnect();
}
