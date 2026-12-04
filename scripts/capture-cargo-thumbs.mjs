// @purpose: Chụp ảnh tĩnh 2D góc chéo 3/4 (640x400 PNG) chuẩn studio trực tiếp từ 23 khối kiện hàng 3D thật (15 nhóm Container ISO + 8 Hàng Dự Án) cho Cẩm nang 2D
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve('public/images/cargo-thumbs');
fs.mkdirSync(OUT_DIR, { recursive: true });
const ONLY_MISSING = process.argv.includes('--only-missing');

const ITEMS = [
  { file: '12G1.png', iso: '12G1', L: 2.991, W: 2.438, H: 2.591, color: '#38BDF8' },
  { file: '22G1.png', iso: '22G1', L: 6.058, W: 2.438, H: 2.591, color: '#38BDF8' },
  { file: '42G1.png', iso: '42G1', L: 12.192, W: 2.438, H: 2.591, color: '#F97316' },
  { file: '45G1.png', iso: '45G1', L: 12.192, W: 2.438, H: 2.896, color: '#EAB308' },
  { file: '28U1.png', iso: '28U1', L: 6.058, W: 2.438, H: 1.295, color: '#F97316', tarp: true, oog: false },
  { file: '22U6.png', iso: '22U6', L: 6.058, W: 2.438, H: 2.591, color: '#38BDF8', oog: false },
  { file: '22P3.png', iso: '22P3', L: 6.058, W: 2.438, H: 2.591, color: '#EAB308', oog: false },
  { file: '42P3.png', iso: '42P3', L: 12.192, W: 2.438, H: 2.591, color: '#EAB308', oog: true },
  { file: '22P1.png', iso: '22P1', L: 6.058, W: 2.438, H: 2.591, color: '#EAB308', oog: false },
  { file: '42P0.png', iso: '42P0', L: 12.192, W: 2.438, H: 0.648, color: '#EAB308', oog: false },
  { file: '22U1.png', iso: '22U1', L: 6.058, W: 2.438, H: 2.591, color: '#F97316', tarp: true, oog: false },
  { file: '45R1.png', iso: '45R1', L: 12.192, W: 2.438, H: 2.896, color: '#F1F5F9' },
  { file: '22T6.png', iso: '22T6', L: 6.058, W: 2.438, H: 2.591, color: '#F1F5F9' },
  { file: '22B0.png', iso: '22B0', L: 6.058, W: 2.438, H: 2.591, color: '#EAB308' },
  { file: '22G3.png', iso: '22G3', L: 6.058, W: 2.438, H: 2.591, color: '#38BDF8' },
  { file: '4EG1.png', iso: '4EG1', L: 12.192, W: 2.500, H: 2.896, color: '#38BDF8' },
  { file: 'crate.png', cargo: 'crate', L: 4.5, W: 2.8, H: 2.6 },
  { file: 'transformer.png', cargo: 'transformer', L: 5.2, W: 2.8, H: 3.2 },
  { file: 'vessel.png', cargo: 'vessel', L: 7.5, W: 2.6, H: 2.6 },
  { file: 'wind_nacelle.png', cargo: 'wind_nacelle', L: 8.5, W: 3.4, H: 3.6 },
  { file: 'excavator.png', cargo: 'excavator', L: 6.4, W: 3.0, H: 3.1 },
  { file: 'boat.png', cargo: 'boat', L: 12.0, W: 3.4, H: 3.2 },
  { file: 'pipe.png', cargo: 'pipe', L: 12.0, W: 2.2, H: 2.2 },
  { file: 'car.png', cargo: 'car', L: 9.0, W: 2.38, H: 2.80 }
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
  const port = 5179;
  const baseUrl = `http://127.0.0.1:${port}/app/`;
  const server = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    env: { ...process.env, VITE_APP_ENV: 'development', VITE_AUTH_DEV_BYPASS: 'true' },
    stdio: 'ignore',
    shell: process.platform === 'win32'
  });

  let browser;
  try {
    await waitForServer(baseUrl);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.body.classList.contains('app-ready'), null, { timeout: 35000 });
    await page.waitForTimeout(800);

    await page.addStyleTag({
      content: 'body > :not(#canvas-container) { display: none !important; } #canvas-container > :not(canvas) { display: none !important; }'
    });

    await page.evaluate(() => {
      document.body.classList.remove('drawer-open');
      window.envManager?.applyPreset('dark_studio');
      const st = window.__LIFTING_RUNTIME__?.api?.getState?.();
      if (st?.cameraFollow) { st.cameraFollow.enabled = false; st.cameraFollow.behavior = 'lock'; st.cameraFollow.smart = false; }
      if (st) st.beamType = 'none';
    });

    const todo = ONLY_MISSING ? ITEMS.filter((it) => !fs.existsSync(path.join(OUT_DIR, it.file))) : ITEMS;
    for (const item of todo) {
      await page.evaluate((it) => {
        const api = window.__LIFTING_RUNTIME__?.api;
        const st = api?.getState?.();
        if (!st || !api) return;
        st.beamType = 'none';
        if (it.oog !== undefined) st.oogHasCargo = it.oog;
        if (it.tarp !== undefined) st.oogTarp = it.tarp;
        if (it.iso) {
          st.isoCode = it.iso;
          st.isoVariant = 'erected';
          st.containerColor = it.color || null;
          const sel = document.getElementById('sel-iso-code-31');
          if (sel) { sel.value = it.iso; sel.dispatchEvent(new Event('change', { bubbles: true })); }
          if (it.color) {
            st.containerColor = it.color;
            const sw = document.querySelector(`[data-iso-paint="${it.color}"]`);
            if (sw && !sw.disabled) sw.click();
          }
        } else if (it.cargo) {
          st.isoCode = null;
          st.cargoType = it.cargo;
          st.L = it.L;
          st.W = it.W;
          st.H = it.H;
          api.rebuildCargoAndRig?.(true);
        }
      }, item);

      if (item.iso) {
        await page.waitForFunction(() => {
          const holder = window.sceneRenderer?.scene?.getObjectByName?.('isoContainerGlbHolder');
          return Boolean(holder && holder.getObjectByName?.('IsoContainerGlbRoot'));
        }, null, { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(250);
      } else {
        await page.waitForTimeout(450);
      }

      const dataUrl = await page.evaluate((it) => {
        const sr = window.sceneRenderer;
        const sc = sr?.scene;
        const renderer = sr?.renderer;
        const origCam = sr?.camera;
        const api = window.__LIFTING_RUNTIME__?.api;
        const st = api?.getState?.();
        const phy = window.__LIFTING_RUNTIME__?.phy;
        if (!sc || !renderer || !origCam || !st) return null;

        // Identify cargo root reliably via userData.gearKind === 'cargo', then keep ONLY the pure cargo visual
        // (strictly hiding padEyeMeshes, hwMeshes/shackles, CoG gizmos, brand plates & dunnage!)
        let cargoRoot = null;
        sc.traverse((o) => {
          if (!cargoRoot && o.userData?.gearKind === 'cargo' && o.parent === sc) cargoRoot = o;
        });

        const savedVis = [];
        const hideObj = (obj) => { savedVis.push([obj, obj.visible]); obj.visible = false; };

        sc.children.forEach((ch) => {
          const n = String(ch.name || '').toLowerCase();
          const isEnv = ch.isLight || n.includes('sky') || n.includes('grid') || n.includes('floor') || n.includes('ground') || n.includes('light');
          if (ch === cargoRoot || isEnv) return;
          hideObj(ch);
        });
        if (cargoRoot) {
          cargoRoot.visible = true;
          cargoRoot.children.forEach((ch) => {
            const isPureVisual = Boolean(
              ch.userData?.meshKey
              || ch.userData?.isoSpec
              || ch.getObjectByName?.('isoContainerGlbHolder')
              || ch.name === 'isoContainerGlbHolder'
            );
            if (!isPureVisual) hideObj(ch);
          });
        }
        sc.traverse((o) => {
          const nm = String(o.name || '');
          if (o.userData?.isCADEdge || /brand|lpBase|padeye|shackle|cog/i.test(nm)) hideObj(o);
        });

        // Clone clean camera with zero viewOffset & dead-center 3/4 isometric framing
        const thumbCam = origCam.clone();
        thumbCam.clearViewOffset?.();
        thumbCam.aspect = 640 / 400;
        thumbCam.fov = 38;

        const L = Number(st.L) || it.L || 6.0;
        const W = Number(st.W) || it.W || 2.4;
        const H = Number(st.H) || it.H || 2.6;
        const cx = Number(phy?.cargoPos?.x) || 0;
        const cz = Number(phy?.cargoPos?.z) || 0;
        const cy = (Number(phy?.cargoPos?.y) || H * 0.5) + (it.oog ? 0.35 : 0);
        const radius = Math.hypot(L * 0.5, W * 0.5, H * 0.5) * (it.oog ? 1.08 : 1.0);
        const dist = Math.max(5.5, radius * 2.15);
        const yaw = 0.66;
        const pitch = 0.33;
        thumbCam.position.set(
          cx + Math.sin(yaw) * Math.cos(pitch) * dist,
          cy + Math.sin(pitch) * dist,
          cz + Math.cos(yaw) * Math.cos(pitch) * dist
        );
        thumbCam.lookAt(cx, cy, cz);
        thumbCam.updateProjectionMatrix();
        thumbCam.updateMatrixWorld(true);

        renderer.setSize(640, 400, false);
        renderer.render(sc, thumbCam);
        const url = renderer.domElement.toDataURL('image/png');
        savedVis.forEach(([ch, v]) => { ch.visible = v; });
        return url;
      }, item);

      if (dataUrl && dataUrl.startsWith('data:image/png;base64,')) {
        fs.writeFileSync(path.join(OUT_DIR, item.file), Buffer.from(dataUrl.slice(22), 'base64'));
        console.log('Captured:', item.file);
      } else {
        throw new Error(`Failed to capture ${item.file}`);
      }
    }
    console.log('Done capturing 17 dead-center 3/4 isometric studio thumbnails!');
  } finally {
    await browser?.close?.();
    try { server.kill('SIGTERM'); } catch { /* ignore */ }
  }
}

run().catch((err) => { console.error(err); process.exit(1); });
