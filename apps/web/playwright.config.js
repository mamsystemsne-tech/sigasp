import { defineConfig } from "@playwright/test";

const apiPort = 3100;
const webPort = 3101;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "procurement-receipt.spec.js",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${webPort}`,
    browserName: "chromium",
    headless: true,
    viewport: { width: 1440, height: 1000 },
  },
  webServer: [
    {
      command: "node e2e/mock-api.cjs",
      url: `http://localhost:${apiPort}/api/v1/health`,
      env: {
        MOCK_API_PORT: String(apiPort),
        MOCK_WEB_ORIGIN: `http://localhost:${webPort}`,
      },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "npm run test:e2e:server",
      url: `http://localhost:${webPort}`,
      env: {
        NEXT_PUBLIC_SIGASP_API_URL: `http://127.0.0.1:${apiPort}/api/v1`,
        NEXT_TELEMETRY_DISABLED: "1",
        PORT: String(webPort),
      },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
