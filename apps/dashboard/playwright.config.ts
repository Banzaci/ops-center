import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,

  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: devices["Desktop Chrome"],
    },
  ],

  webServer: [
    {
      name: "NestJS",
      cwd: "../api",
      command: "node scripts/start-e2e.mjs",
      url: "http://127.0.0.1:3101/v1/health",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      name: "Next.js",
      command: "npm run dev -- --port 3100",
      url: "http://localhost:3100/login",
      reuseExistingServer: false,
      env: {
        APP_ORIGIN: "http://localhost:3100",
        API_URL: "http://127.0.0.1:3101/v1",
      },
    },
  ],
});