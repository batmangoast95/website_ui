import { defineConfig, devices } from "@playwright/test";
const url = process.env.VITE_SUPABASE_URL;
if (url !== "http://127.0.0.1:54321" && url !== "http://localhost:54321") {
  throw new Error("Isolated tests require local Supabase at 127.0.0.1:54321.");
}
if (!process.env.VITE_SUPABASE_PUBLISHABLE_KEY || !process.env.NOIR_TEST_SERVICE_KEY) {
  throw new Error("Local Supabase test keys are missing.");
}
export default defineConfig({
  testDir: "./tests/isolated",
  workers: 1,
  retries: 0,
  timeout: 180000,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:4175", actionTimeout: 10000, navigationTimeout: 20000, ...devices["Desktop Chrome"] },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4175 --strictPort",
    url: "http://127.0.0.1:4175",
    timeout: 30000,
    reuseExistingServer: false
  }
});
