// @purpose: Chụp bộ 5 ảnh nghiệm thu 1920x1080 cho SafeLift3D v8.8 vào artifacts/v88_brand_ux_audit/
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve('artifacts/v88_brand_ux_audit');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try { const res = await fetch(url); if (res.ok) return true; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Dev server did not start at ${url}`);
}

async function run() {
  const port = 5182;
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    env: { ...process.env, VITE_APP_ENV: 'development', VITE_AUTH_DEV_BYPASS: 'true' },
    stdio: 'ignore',
    shell: process.platform === 'win32'
  });

  let browser;
  try {
    await waitForServer(`${base}/vi/`);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

    // 1. Landing VI Full-Bleed Hero
    await page.goto(`${base}/vi/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, '01_landing_vi_hero_fullwidth.png'), fullPage: false });
    console.log('Saved 01_landing_vi_hero_fullwidth.png');

    // 2. Landing VI About Section above Footer
    await page.locator('#ve-tac-gia').scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT_DIR, '02_landing_vi_about_section.png'), fullPage: false });
    console.log('Saved 02_landing_vi_about_section.png');

    // 3. Academy VI Initial Screen showing 6 STS 3D cards upfront
    await page.goto(`${base}/vi/cam-nang/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-sts-overview-band] img', { timeout: 15000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT_DIR, '03_academy_vi_initial_with_sts.png'), fullPage: false });
    console.log('Saved 03_academy_vi_initial_with_sts.png');

    // 4. Academy VI STS 3D Lab Full-Width
    await page.locator('[data-open-sts-fleet="twin_sts"]').first().click();
    await page.waitForSelector('.sts-lab-stage-wrap canvas', { timeout: 15000 });
    await page.waitForTimeout(1200);
    await page.locator('.sts-lab-shell').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT_DIR, '04_academy_vi_sts_3d_lab_fullwidth.png'), fullPage: false });
    console.log('Saved 04_academy_vi_sts_3d_lab_fullwidth.png');

    // 5. /app/ Close-up of painted-on 3D stencil on Lifting Beam / Spreader web
    await page.goto(`${base}/app/?lang=vi&cargo=iso40&iso=42G1&beam=lifting_beam&load=28&L=6.06&W=2.44&H=2.59`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#canvas-container canvas', { timeout: 25000 });
    await page.waitForFunction(() => {
      const sp = document.getElementById('app-loading-screen');
      return !sp || getComputedStyle(sp).display === 'none' || Number(getComputedStyle(sp).opacity) < 0.05;
    }, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(900);

    const info = await page.evaluate(() => {
      const dr = document.getElementById('right-side-drawer');
      if (dr && !dr.classList.contains('drawer-closed')) document.getElementById('btn-toggle-drawer')?.click();
      const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
      if (st?.cameraFollow) { st.cameraFollow.enabled = false; st.cameraFollow.behavior = 'lock'; st.cameraFollow.smart = false; }
      const sr = window.sceneRenderer;
      const sc = sr?.scene;
      if (!sr || !sc || !sr.camera || !sr.renderer) return null;
      let target = null;
      sc.traverse((o) => { if (!target && o.name === 'spreader_brand_front') target = o; });
      if (!target) return null;
      sc.updateMatrixWorld(true);
      const wp = target.getWorldPosition(target.position.clone());
      // Lock camera dead-center on the painted-on 3D stencil for crisp close-up audit
      const cam = sr.camera;
      const ctrl = sr.controls || sr.orbitControls || window.controls;
      if (ctrl) { ctrl.enabled = false; ctrl.target?.set?.(wp.x, wp.y, wp.z); }
      const origRender = sr.renderer.render.bind(sr.renderer);
      sr.renderer.render = (s, c) => {
        c.clearViewOffset?.();
        c.position.set(wp.x + 0.12, wp.y + 0.06, wp.z + 1.55);
        c.lookAt(wp.x, wp.y, wp.z);
        c.updateMatrixWorld(true);
        return origRender(s, c);
      };
      sr.renderer.render(sc, cam);
      return { wp: [wp.x, wp.y, wp.z], zLocal: target.position.z, visible: target.visible };
    });
    console.log('Shot 05 target info:', info);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT_DIR, '05_app_3d_painted_stencil_closeup.png'), fullPage: false });
    console.log('Saved 05_app_3d_painted_stencil_closeup.png');
  } finally {
    await browser?.close?.();
    try { server.kill('SIGTERM'); } catch { /* ignore */ }
  }
}

run().catch((err) => { console.error(err); process.exit(1); });
