import assert from "node:assert/strict";
import { test } from "node:test";
import { getApiBaseUrl } from "./api-url.js";

const originalApiUrl = process.env.NEXT_PUBLIC_SIGASP_API_URL;
const originalNodeEnv = process.env.NODE_ENV;

function restoreEnvironment() {
  if (originalApiUrl === undefined) delete process.env.NEXT_PUBLIC_SIGASP_API_URL;
  else process.env.NEXT_PUBLIC_SIGASP_API_URL = originalApiUrl;
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
}

test("uses the documented local API URL when development has no explicit URL", () => {
  delete process.env.NEXT_PUBLIC_SIGASP_API_URL;
  process.env.NODE_ENV = "development";

  try {
    assert.equal(getApiBaseUrl(), "http://localhost:3000/api/v1");
  } finally {
    restoreEnvironment();
  }
});

test("uses the configured API URL instead of the development default", () => {
  process.env.NEXT_PUBLIC_SIGASP_API_URL = "http://localhost:3200/api/v1/";
  process.env.NODE_ENV = "development";

  try {
    assert.equal(getApiBaseUrl(), "http://localhost:3200/api/v1");
  } finally {
    restoreEnvironment();
  }
});

test("requires an explicit API URL outside development", () => {
  delete process.env.NEXT_PUBLIC_SIGASP_API_URL;
  process.env.NODE_ENV = "production";

  try {
    assert.throws(
      () => getApiBaseUrl(),
      /NEXT_PUBLIC_SIGASP_API_URL n’est pas configurée/,
    );
  } finally {
    restoreEnvironment();
  }
});
