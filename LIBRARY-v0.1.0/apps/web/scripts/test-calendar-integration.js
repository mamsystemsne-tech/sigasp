import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth/password.js";

const appUrl = new URL(process.env.APP_URL ?? "");
if (appUrl.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname)) {
  throw new Error("Calendar integration tests require a loopback APP_URL.");
}
if (
  !process.env.AUTH_SECRET
  || Buffer.byteLength(process.env.AUTH_SECRET, "utf8") < 32
  || process.env.AUTH_SECRET === "replace-with-a-random-secret-of-at-least-32-bytes"
) {
  throw new Error("Calendar integration tests require a non-placeholder AUTH_SECRET of at least 32 bytes.");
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

async function makeUser(email, role = "USER") {
  const user = await prisma.user.create({
    data: {
      email,
      name: "Temporary calendar integration account",
      passwordHash: await hashPassword(randomBytes(32).toString("base64url")),
      role,
    },
  });
  users.push(user.id);
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + 60_000),
    },
  });
  sessions.push(hashToken(token));
  return { user, token };
}

async function json(response) {
  return response.json();
}

try {
  const owner = await makeUser(`calendar-owner-${suffix}@example.invalid`);
  const other = await makeUser(`calendar-admin-${suffix}@example.invalid`, "ADMIN");
  const unauthenticated = await fetch(`${baseUrl}/api/calendar/events`);
  assert.equal(unauthenticated.status, 401);

  const forbiddenOrigin = await fetch(`${baseUrl}/api/calendar/events`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(forbiddenOrigin.status, 403);

  const invalidDates = await fetch(`${baseUrl}/api/calendar/events`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(owner.token) },
    body: JSON.stringify({
      title: "Invalid interval",
      startsAt: "2026-10-20T12:00:00.000Z",
      endsAt: "2026-10-20T11:00:00.000Z",
    }),
  });
  assert.equal(invalidDates.status, 400);

  const createdResponse = await fetch(`${baseUrl}/api/calendar/events`, {
    method: "POST",
    headers: { ...originHeaders, ...authHeaders(owner.token) },
    body: JSON.stringify({
      title: "Temporary calendar event",
      description: "Integration test",
      startsAt: "2026-10-20T09:00:00.000Z",
      endsAt: "2026-10-20T10:00:00.000Z",
    }),
  });
  assert.equal(createdResponse.status, 201);
  const created = await json(createdResponse);
  assert.match(created.id, /^[0-9a-f-]{36}$/i);

  const otherEvent = await prisma.calendarEvent.create({
    data: {
      ownerId: other.user.id,
      title: "Private event",
      startsAt: new Date("2026-10-20T09:00:00.000Z"),
      endsAt: new Date("2026-10-20T10:00:00.000Z"),
    },
  });
  const rangeResponse = await fetch(`${baseUrl}/api/calendar/events?from=2026-10-01T00%3A00%3A00.000Z&to=2026-11-01T00%3A00%3A00.000Z`, {
    headers: authHeaders(owner.token),
  });
  assert.equal(rangeResponse.status, 200);
  const range = await json(rangeResponse);
  assert.deepEqual(range.items.map((event) => event.id), [created.id]);
  assert.ok(!range.items.some((event) => event.id === otherEvent.id));

  const adminRangeResponse = await fetch(`${baseUrl}/api/calendar/events?from=2026-10-01T00%3A00%3A00.000Z&to=2026-11-01T00%3A00%3A00.000Z`, {
    headers: authHeaders(other.token),
  });
  assert.equal(adminRangeResponse.status, 200);
  const adminRange = await json(adminRangeResponse);
  assert.deepEqual(adminRange.items.map((event) => event.id), [otherEvent.id]);
  assert.ok(!adminRange.items.some((event) => event.id === created.id));

  const spanningPatch = await fetch(`${baseUrl}/api/calendar/events/${created.id}`, {
    method: "PATCH",
    headers: { ...originHeaders, ...authHeaders(owner.token) },
    body: JSON.stringify({
      startsAt: "2026-10-19T09:00:00.000Z",
      endsAt: "2026-10-20T10:00:00.000Z",
    }),
  });
  assert.equal(spanningPatch.status, 200);
  const overlappingRangeResponse = await fetch(`${baseUrl}/api/calendar/events?from=2026-10-20T00%3A00%3A00.000Z&to=2026-10-21T00%3A00%3A00.000Z`, {
    headers: authHeaders(owner.token),
  });
  assert.equal(overlappingRangeResponse.status, 200);
  const overlappingRange = await json(overlappingRangeResponse);
  assert.deepEqual(overlappingRange.items.map((event) => event.id), [created.id]);

  const boundaryPatch = await fetch(`${baseUrl}/api/calendar/events/${created.id}`, {
    method: "PATCH",
    headers: { ...originHeaders, ...authHeaders(owner.token) },
    body: JSON.stringify({
      startsAt: "2026-10-19T09:00:00.000Z",
      endsAt: "2026-10-20T00:00:00.000Z",
    }),
  });
  assert.equal(boundaryPatch.status, 200);
  const boundaryRangeResponse = await fetch(`${baseUrl}/api/calendar/events?from=2026-10-20T00%3A00%3A00.000Z&to=2026-10-21T00%3A00%3A00.000Z`, {
    headers: authHeaders(owner.token),
  });
  assert.equal(boundaryRangeResponse.status, 200);
  assert.deepEqual((await json(boundaryRangeResponse)).items, []);

  const otherRead = await fetch(`${baseUrl}/api/calendar/events/${otherEvent.id}`, {
    headers: authHeaders(owner.token),
  });
  assert.equal(otherRead.status, 404);

  const patchResponse = await fetch(`${baseUrl}/api/calendar/events/${created.id}`, {
    method: "PATCH",
    headers: { ...originHeaders, ...authHeaders(owner.token) },
    body: JSON.stringify({
      title: "Updated calendar event",
      startsAt: "2026-10-21T09:00:00.000Z",
      endsAt: "2026-10-21T10:00:00.000Z",
    }),
  });
  assert.equal(patchResponse.status, 200);
  const updated = await json(patchResponse);
  assert.equal(updated.title, "Updated calendar event");
  assert.equal(updated.startsAt, "2026-10-21T09:00:00.000Z");
  assert.equal(updated.endsAt, "2026-10-21T10:00:00.000Z");

  const otherPatch = await fetch(`${baseUrl}/api/calendar/events/${created.id}`, {
    method: "PATCH",
    headers: { ...originHeaders, ...authHeaders(other.token) },
    body: JSON.stringify({ startsAt: "2026-10-22T09:00:00.000Z", endsAt: "2026-10-22T10:00:00.000Z" }),
  });
  assert.equal(otherPatch.status, 404);

  const deleteResponse = await fetch(`${baseUrl}/api/calendar/events/${created.id}`, {
    method: "DELETE",
    headers: { origin: baseUrl, ...authHeaders(owner.token) },
  });
  assert.equal(deleteResponse.status, 200);
  assert.deepEqual(await json(deleteResponse), { success: true });
  console.info("PASS: authenticated calendar CRUD, range filters, Origin validation, date validation, and owner isolation.");
} finally {
  if (users.length) await prisma.user.deleteMany({ where: { id: { in: users } } });
  if (sessions.length) await prisma.session.deleteMany({ where: { tokenHash: { in: sessions } } });
  await prisma.$disconnect();
}
