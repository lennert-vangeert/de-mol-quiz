import { defineConfig, devices } from "@playwright/test";

/** Run through `npm run test:e2e`, which starts the emulators. */
export default defineConfig({
  testDir: "e2e",
  // One worker: every test resets the same emulator database.
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:4100",
    viewport: { width: 1400, height: 1000 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: "npm run vite -- --port 4100 --strictPort",
    url: "http://localhost:4100",
    env: { VITE_APP_ENV: "dev", VITE_ISACTIVE: "true" },
    reuseExistingServer: false,
  },
});
