// @purpose: Chụp 6 ảnh studio 3/4 sắc nét (640x400 PNG) cho 6 dòng Ngáng Cẩu Bờ QC/STS dùng đúng StsSuiteAssembler.js qua Playwright
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve('public/images/sts-thumbs');
fs.mkdirSync(OUT_DIR, { recursive: true });

const FLEETS = [
  { id: 'twin_sts', mode: '40ft' },
  { id: 'single_sts', mode: '40ft' },
  { id: 'tandem_sts', mode: '40ft' },
  { id: 'ohf', mode: '40ft' },
  { id: 'hook_beam', mode: '40ft' },
  { id: 'headblock', mode: '40ft' }
];

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { const res = await fetch(url); if (res.ok) return true; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Dev server did not start at ${url}`);
}

async function run() {
  const port = 5181;
  const baseUrl = `http://127.0.0.1:${port}/academy/`;
  const server = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    env: { ...process.env, VITE_APP_ENV: 'development', VITE_AUTH_DEV_BYPASS: 'true' },
    stdio: 'ignore',
    shell: process.platform === 'win32'
  });

  let browser;
  try {
    await waitForServer(baseUrl);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-academy-tab="sts"]', { timeout: 20000 });
    await page.locator('[data-academy-tab="sts"]').first().click();
    await page.waitForSelector('.sts-lab-stage-wrap canvas', { timeout: 20000 });
    await page.waitForTimeout(1000);

    await page.addStyleTag({
      content: `
        .sts-lab-stage-hud, .sts-visual-strip, .sts-lab-cams, .sts-corner-sig { display: none !important; }
        .sts-lab-stage-wrap { width: 640px !important; height: 400px !important; min-height: 400px !important; border-radius: 0 !important; border: 0 !important; }
      `
    });
    await page.waitForTimeout(350);

    const stage = page.locator('.sts-lab-stage-wrap');
    for (const f of FLEETS) {
      await page.locator(`.sts-lab-panel [data-sts-fleet="${f.id}"]`).first().click();
      await page.waitForTimeout(1100);
      const outPath = path.join(OUT_DIR, `${f.id}.png`);
      await stage.screenshot({ path: outPath });
      console.log('Captured STS thumb:', `${f.id}.png`);
    }
  } finally {
    await browser?.close?.();
    try { server.kill('SIGTERM'); } catch { /* ignore */ }
  }
}

run().catch((err) => { console.error(err); process.exit(1); });
