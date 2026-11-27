import assert from "node:assert/strict";
import test from "node:test";
import { onRequestError } from "./instrumentation.js";

test("request error logging emits safe metadata without URL, headers, or error details", async () => {
  const originalError = console.error;
  const records = [];
  console.error = (value) => records.push(JSON.parse(value));

  try {
    await onRequestError(
      Object.assign(new Error("password=top-secret"), { digest: "private-digest" }),
      {
        method: "POST",
        path: "/api/auth/login?token=private-token",
        headers: { authorization: "Bearer private-token", cookie: "session=private-token" },
      },
      { routePath: "/app/api/auth/login/route", routeType: "route" },
    );
  } finally {
    console.error = originalError;
  }

  assert.equal(records.length, 1);
  assert.deepEqual(Object.keys(records[0]).sort(), [
    "errorName",
    "event",
    "method",
    "route",
    "routeType",
    "timestamp",
  ]);
  assert.equal(records[0].event, "next_request_error");
  assert.equal(records[0].method, "POST");
  assert.equal(records[0].route, "/app/api/auth/login/route");
  assert.equal(records[0].routeType, "route");
  assert.equal(records[0].errorName, "Error");
  assert.doesNotMatch(JSON.stringify(records[0]), /top-secret|private-token|private-digest/);
  assert.ok(Number.isFinite(Date.parse(records[0].timestamp)));
});
