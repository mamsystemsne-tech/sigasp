import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiClient, ApiError } from "./api-client.js";

const originalApiUrl = process.env.NEXT_PUBLIC_SIGASP_API_URL;
process.env.NEXT_PUBLIC_SIGASP_API_URL = "https://api.example.test/api/v1";

test("login sends credentials without cookies and keeps the returned session in memory", async () => {
  let requestOptions;
  const client = new ApiClient(async (_url, options) => {
    requestOptions = options;
    return Response.json({
      accessToken: "access",
      refreshToken: "refresh",
      user: { id: "user-1" },
      mfaEnrollmentRequired: false,
    });
  });

  const session = await client.login({
    tenantCode: "SIGASP",
    email: "user@example.test",
    password: "example-password",
  });

  assert.equal(session.user.id, "user-1");
  assert.equal(requestOptions.credentials, "omit");
  assert.equal(requestOptions.headers.Authorization, undefined);
  await client.request("protected");
  assert.equal(requestOptions.headers.Authorization, "Bearer access");
});

test("API fetch preserves the global receiver required by browser fetch", async () => {
  const client = new ApiClient(function fetchWithGlobalReceiver() {
    assert.equal(this, globalThis);
    return Response.json({ ok: true });
  });

  assert.deepEqual(await client.request("health"), { ok: true });
});

test("parallel unauthorized requests rotate a refresh token only once", async () => {
  let refreshRequests = 0;
  const protectedAuthorization = [];
  const client = new ApiClient(async (url, options) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith("/auth/refresh")) {
      refreshRequests += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return Response.json({
        accessToken: "access-new",
        refreshToken: "refresh-new",
      });
    }

    protectedAuthorization.push(options.headers.Authorization);
    if (options.headers.Authorization === "Bearer access-old") {
      return Response.json({ code: "UNAUTHORIZED" }, { status: 401 });
    }

    return Response.json({ ok: true });
  });
  client.setSession({ accessToken: "access-old", refreshToken: "refresh-old" });

  const results = await Promise.all([
    client.request("protected/one"),
    client.request("protected/two"),
  ]);

  assert.equal(refreshRequests, 1);
  assert.deepEqual(results, [{ ok: true }, { ok: true }]);
  const resultAfterRefresh = await client.request("protected/three");
  assert.deepEqual(resultAfterRefresh, { ok: true });
  assert.equal(protectedAuthorization.at(-1), "Bearer access-new");
});

test("HTTP errors preserve safe code and request reference", async () => {
  const client = new ApiClient(async () => Response.json({
    statusCode: 403,
    code: "INSUFFICIENT_PERMISSION",
    message: "Request failed",
    requestId: "request-123",
  }, { status: 403 }));

  await assert.rejects(client.request("protected"), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 403);
    assert.equal(error.code, "INSUFFICIENT_PERMISSION");
    assert.equal(error.requestId, "request-123");
    return true;
  });
});

test.after(() => {
  if (originalApiUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SIGASP_API_URL;
  } else {
    process.env.NEXT_PUBLIC_SIGASP_API_URL = originalApiUrl;
  }
});
