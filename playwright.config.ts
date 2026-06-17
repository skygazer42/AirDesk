import { defineConfig, devices } from "@playwright/test";

const loopbackNoProxy = mergeNoProxy(process.env.NO_PROXY, ["127.0.0.1", "localhost", "::1"]);
process.env.NO_PROXY = loopbackNoProxy;
process.env.no_proxy = loopbackNoProxy;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  use: {
    baseURL: "http://127.0.0.1:4174",
    permissions: ["camera"],
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    launchOptions: {
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
    },
  },
  webServer: {
    command: `NO_PROXY=${loopbackNoProxy} no_proxy=${loopbackNoProxy} npm run dev -- --port 4174`,
    url: "http://127.0.0.1:4174",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium-desktop",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "chromium-mobile",
      use: { ...devices["Pixel 5"] },
    },
  ],
});

function mergeNoProxy(existing: string | undefined, additions: string[]): string {
  const values = new Set(
    (existing ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );

  additions.forEach((value) => values.add(value));
  return Array.from(values).join(",");
}
