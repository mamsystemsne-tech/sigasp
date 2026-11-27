import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } }
      : {}),
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "node --import ./scripts/load-root-env.js .next/standalone/apps/web/server.js",
    url: "http://localhost:3100/login",
    env: { HOSTNAME: "127.0.0.1", PORT: "3100", APP_URL: "http://localhost:3100" },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
