// @purpose: Cấu hình Playwright tối ưu Intel Arc GPU (Local 4 workers song song @ 1920x1080) & fallback SwiftShader an toàn cho CI
import { defineConfig } from '@playwright/test';

const IS_CI = Boolean(process.env.CI);
const GPU_ARGS = [
  '--use-gl=angle',
  '--use-angle=d3d11',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--enable-gpu-rasterization',
  '--disable-gpu-vsync'
];

export default defineConfig({
  testDir: './e2e',
  timeout: IS_CI ? 180_000 : 45_000,
  workers: IS_CI ? 1 : 4,
  fullyParallel: !IS_CI,
  retries: IS_CI ? 1 : 0,
  expect: {
    timeout: 8_000
  },
  reporter: [['./scripts/playwright_progress_reporter.mjs']],
  use: {
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://127.0.0.1:5178/app/',
    trace: 'on-first-retry',
    viewport: { width: 1920, height: 1080 },
    actionTimeout: IS_CI ? 20_000 : 10_000,
    ...(IS_CI ? {} : {
      launchOptions: { args: GPU_ARGS }
    })
  },
  projects: [
    {
      name: 'fhd-1080p',
      use: { viewport: { width: 1920, height: 1080 } }
    }
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5178 --strictPort',
    url: 'http://127.0.0.1:5178',
    env: {
      VITE_APP_ENV: 'development',
      VITE_AUTH_DEV_BYPASS: 'true'
    },
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === 'true',
    timeout: 120_000
  }
});
