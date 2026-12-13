import { defineConfig } from "@playwright/test";

const apiPort = 3100;
const webPort = 3101;
const apiEnvironment = {
  NODE_ENV: "test",
  PORT: String(apiPort),
  DATABASE_HOST: process.env.DATABASE_HOST,
  DATABASE_PORT: process.env.DATABASE_PORT,
  DATABASE_NAME: process.env.DATABASE_NAME,
  DATABASE_USER: process.env.DATABASE_USER,
  DATABASE_PASSWORD: process.env.DATABASE_PASSWORD,
  MIGRATION_DATABASE_USER: process.env.MIGRATION_DATABASE_USER,
  MIGRATION_DATABASE_PASSWORD: process.env.MIGRATION_DATABASE_PASSWORD,
  DATABASE_SSL: process.env.DATABASE_SSL || "false",
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  MFA_ENCRYPTION_KEY: process.env.MFA_ENCRYPTION_KEY,
  AUTH_LOGIN_IP_LIMIT: "1000",
  AUTH_LOGIN_ACCOUNT_LIMIT: "1000",
  CORS_ORIGINS: `http://localhost:${webPort}`,
};

export default defineConfig({
  testDir: "./e2e",
  testMatch: "real-api.spec.js",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: "list",
  outputDir: "./test-results/real-api",
  use: {
    baseURL: `http://localhost:${webPort}`,
    browserName: "chromium",
    headless: true,
    viewport: { width: 1440, height: 1000 },
  },
  webServer: [
    {
      command: "node ../api/src/main.js",
      url: `http://127.0.0.1:${apiPort}/api/v1/health`,
      env: apiEnvironment,
      reuseExistingServer: false,
      timeout: 60_000,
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
