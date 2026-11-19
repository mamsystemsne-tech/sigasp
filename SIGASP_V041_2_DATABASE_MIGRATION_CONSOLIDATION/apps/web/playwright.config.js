const { defineConfig, devices } = require("@playwright/test");
module.exports = defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry"
  },
  webServer: [
    {
      cwd: "../api",
      command: "node -e \"process.env.PORT='3101'; process.env.WEB_ORIGIN='http://127.0.0.1:3000'; process.env.AUTH_RATE_LIMIT='100'; require('./src/main')\"",
      url: "http://127.0.0.1:8000/api/v1/health",
      reuseExistingServer: false,
    },
    {
      cwd: ".",
      command: "node ../../node_modules/next/dist/bin/next dev --port 3100",
      url: "http://127.0.0.1:3000",
      reuseExistingServer: false,
      env: {
        NEXT_DISABLE_DEVTOOL: "1",
        NEXT_PUBLIC_API_URL: "http://127.0.0.1:8000/api/v1"
      }
    }
  ],
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:3000" } },
    { name: "mobile", use: { ...devices["Pixel 5"], baseURL: "http://127.0.0.1:3000" } }
  ]
});
