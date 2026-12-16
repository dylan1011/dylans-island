// End-to-end smoke tests against the real build, served with the real vercel.json headers.
import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT || 4173);
// E2E_BASE_URL runs the same tests against an already running site (Docker, a preview URL).
const external = process.env.E2E_BASE_URL;
const gpuArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: external || `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { args: gpuArgs, executablePath: process.env.CHROME_PATH || undefined },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: external ? undefined : {
    command: 'node scripts/serve.mjs',
    env: { PORT: String(port), LOG_REQUESTS: 'false' },
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
