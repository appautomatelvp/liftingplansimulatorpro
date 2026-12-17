// @purpose: Capture 3 1920x1080 visual proof screenshots into artifacts/v94_60fps_vfx_audit/ (STS Loader, Native 1080p Sharp Fleet & HDR Sparks/Dust VFX)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve('artifacts/v94_60fps_vfx_audit');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function probeUrl(url) { try { const r = await fetch(url); return r.ok; } catch { return false; } }

async function ensureServer() {
  const port = 5186;
  const base = `http://127.0.0.1:${port}`;
  const proc = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    env: { ...process.env, VITE_APP_ENV: 'development', VITE_AUTH_DEV_BYPASS: 'true' },
    stdio: 'ignore',
    shell: process.platform === 'win32'
  });
  for (let i = 0; i < 60; i++) {
    if (await probeUrl(`${base}/app/`)) return { base, proc };
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error('Vite server failed to start for v9.4 60FPS/VFX capture');
}

async function lockCameraAndRender(page, camPos, lookTarget) {
  await page.evaluate(([cp, lt]) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt?.api?.getState?.(), phy = rt?.api?.getPhy?.();
    if (st?.cameraFollow) { st.cameraFollow.enabled = false; st.cameraFollow.behavior = 'lock'; st.cameraFollow.userManual = true; }
    rt?.api?.updateSceneAndTelemetry?.();
    const sr = window.sceneRenderer, cam = sr?.camera;
    if (!sr || !cam) return;
    cam.clearViewOffset?.(); cam.position.set(cp[0], cp[1], cp[2]); cam.lookAt(lt[0], lt[1], lt[2]); cam.updateMatrixWorld(true);
    const Vec3 = sr.camera.position.constructor;
    window.GFX?.updateTightFocusSunShadows?.({ Vector3: Vec3 }, { envManager: sr.envManager, scene: sr.scene, phy, state: st, aoPass: sr.aoPass });
    sr.shadowFreeze?.invalidate?.(4);
    for (let i = 0; i < 3; i++) sr.render(0.016, { force: true, state: st, phy });
  }, [camPos, lookTarget]);
  await page.waitForTimeout(180);
}

async function snap(page, filename) {
  await page.screenshot({ path: path.join(OUT_DIR, filename), fullPage: false });
  console.log(`[v9.4 Audit] Saved ${filename}`);
}

async function run() {
  const { base, proc } = await ensureServer();
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization']
  });
  try {
    // 1. Academy STS Full-Stage Loader 1080p
    const acPage = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1.0 });
    acPage.on('pageerror', (e) => console.error('[academy pageerror]', e.message));
    await acPage.goto(`${base}/academy/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await acPage.waitForSelector('[data-open-sts-fleet]', { timeout: 20000 });
    await acPage.click('[data-academy-tab="sts"]');
    await acPage.waitForSelector('[data-sts-canvas]', { timeout: 20000 });
    await acPage.evaluate(() => {
      const stage = document.querySelector('.sl-loader-stage');
      if (stage) {
        stage.classList.add('is-visible');
        stage.setAttribute('aria-hidden', 'false');
        const pct = stage.querySelector('[data-sl-pct]'); if (pct) pct.textContent = '54%';
        const ph = stage.querySelector('[data-sl-phase]'); if (ph) ph.textContent = '2. Tối ưu Lưới & Khớp Vật lý SI';
        const bar = stage.querySelector('[data-sl-bar]'); if (bar) bar.style.transform = 'scaleX(0.54)';
        const ring = stage.querySelector('[data-sl-ring]'); if (ring) ring.style.strokeDashoffset = '69.37';
        stage.querySelectorAll('[data-sl-step]').forEach((s, idx) => { s.classList.toggle('is-done', idx < 1); s.classList.toggle('is-active', idx === 1); });
      }
    });
    await acPage.waitForTimeout(160);
    await snap(acPage, '01_academy_sts_full_stage_loader_1080p.png');
    await acPage.close();

    // 2. Heavy 42G1 Fleet on HiDPI=1.5 clamped to Native 1080p DPR=1.0
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1.5 });
    await page.goto(`${base}/app/?lang=vi`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__ISO_SELECTOR_API__ && window.sceneRenderer), null, { timeout: 25000 });
    await page.waitForTimeout(800);

    const dprMeasured = await page.evaluate(() => {
      window.SafeLiftAudio?.setMuted?.(true); window.simAudio?.setMuted?.(true);
      window.__SAFELIFT_DETERMINISTIC_STEP_MODE__ = true;
      window.sceneRenderer?.envManager?.applyPreset?.('industrial_daylight');
      document.querySelectorAll('#right-side-drawer,#left-quick-panel,#top-bar,#bottom-dock-bar,.floating-toast,#app-loading-screen,#twistlock-hud-bar').forEach((el) => { el.style.display = 'none'; });
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      window.__ISO_SELECTOR_API__.applyIsoSelection('42G1');
      st.beamType = 'spreader'; st.weight = 30.48; st.transportMode = 'trailer_to_trailer';
      st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT'; st.transportTrailerBId = 'FLATBED_40FT_3AXLE';
      rt.api.rebuildCargoAndRig(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      rt.api.updateSceneAndTelemetry?.();
      return window.sceneRenderer?.renderer?.getPixelRatio?.() ?? 0;
    });
    await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), null, { timeout: 15000 });
    await page.waitForTimeout(550);
    await lockCameraAndRender(page, [-13.8, 6.8, 14.8], [0.4, 2.2, -0.4]);
    await snap(page, '02_heavy_42g1_fleet_native_1080p_sharp.png');
    console.log(`[v9.4 Audit] HiDPI 1.5 -> clamped DPR=${dprMeasured}`);

    // 3. Heavy Cargo Drop: Zero-GC Volumetric Dust Plumes & HDR Selective-Bloom Bouncing Sparks
    const vfxStats = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.transportMode = 'none'; st.beamType = 'none'; st.cargoType = 'crate'; st.L = 4.2; st.W = 2.2; st.H = 2.0; st.weight = 22.0;
      rt.api.rebuildCargoAndRig(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      const sc = window.sceneRenderer?.scene;
      rt.destructionFx?.evaluateCargoImpact?.({
        scene: sc, state: st, phy,
        impactPos: { x: 0, y: 0.15, z: 0 }, impactSpeedMps: 7.4, dropHeightM: 2.8, massKg: 22000, floorY: 0
      });
      const pool = window.GFX?.getOrCreateImpactVfxPool?.(sc);
      pool?.emitDustPlume?.({ origin: { x: 0, y: 0.12, z: 0 }, radiusM: 1.8, massKg: 22000, impactSpeedMps: 7.4, count: 48 });
      pool?.emitSparkBurst?.({ origin: { x: 0, y: 0.25, z: 0 }, count: 64, speedScale: 1.5 });
      for (let i = 0; i < 6; i++) window.GFX?.stepImpactVfxPool?.(sc, 1 / 60, window.sceneRenderer?.camera, 0);
      rt.api.updateSceneAndTelemetry?.();
      return pool?.getStats?.() || null;
    });
    await lockCameraAndRender(page, [4.9, 2.2, 6.2], [0, 0.75, 0]);
    await snap(page, '03_heavy_drop_volumetric_dust_hdr_sparks_1080p.png');
    console.log('[v9.4 Audit] VFX Stats:', JSON.stringify(vfxStats));
    await page.close();
  } finally {
    await browser.close();
    try { if (process.platform === 'win32') spawn('taskkill', ['/pid', String(proc.pid), '/f', '/t']); else proc.kill('SIGKILL'); } catch (_) {}
  }
}

run().catch((err) => { console.error(err); process.exit(1); });
