// @purpose: E2E 1920x1080 V9.9.7 — quét/chọn bất kỳ điểm dọc cáp, sửa cô lập từng nhánh, xoay 360° đầu trâu SL-CHB65, tối ưu cáp số nguyên SL-HB65 & đồng bộ PDF SSOT
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const AUDIT_DIR = 'artifacts/v997_audit';

async function bootAppWithProbe(page, urlQuery = '?aaa_probe=1&lang=vi') {
  fs.mkdirSync(AUDIT_DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/safelift-demo-theme\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text());
  });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.route('**/*.mp3', (r) => r.abort());
  await page.route('**/src/sim/library/modules/MainAnimationLoop.js*', async (route) => {
    const resp = await route.fetch();
    const body = (await resp.text()).replace(
      'export function runAnimateFrame(deps) {',
      'export function runAnimateFrame(deps) { if (typeof window !== "undefined") window.__V997_DEPS__ = deps;'
    );
    await route.fulfill({ response: resp, body });
  });
  await page.goto(`/app/${urlQuery}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__V997_DEPS__?.sling3DPool && window.sceneRenderer?.renderer), null, { timeout: 35000 });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    document.querySelectorAll('#app-loading-splash, #boot-splash, #tactical-loading-overlay, #app-loading-screen').forEach((el) => { el.style.display = 'none'; });
  });
  return errors;
}

test.describe('SafeLift3D V9.9.7 — Per-Item 3D Pick, SL-CHB65/HB65 360 Swivel, Integer Slings & PDF SSOT', () => {
  test('1. Off-center 3D sling pick, single-item edit isolation, explicit sync & Ctrl+Drag marquee', async ({ page }) => {
    test.setTimeout(90000);
    const errors = await bootAppWithProbe(page);

    await page.evaluate(async () => {
      if (document.body.classList.contains('drawer-open')) document.getElementById('btn-close-drawer')?.click();
      const rt = window.__LIFTING_RUNTIME__; const st = rt.api.getState();
      st.beamType = 'spreader'; st.slingType = 'chain'; st.weight = 24;
      await rt.api.rebuildCargoAndRig?.(true);
    });
    await page.locator('#btn-pretension').click();
    await page.waitForTimeout(800);

    // Project off-center point (t = 0.40, strictly clear of drawer & shackles) on foreground leg
    const pt = await page.evaluate(() => {
      const deps = window.__V997_DEPS__;
      const cam = deps.camera;
      const canvas = document.querySelector('#canvas-container canvas');
      const rect = canvas.getBoundingClientRect();
      const legs = (deps.sling3DPool || []).filter((s) => s?.group?.visible && s.drawMeta?.role === 'leg' && s.pathPoints?.length >= 4);
      if (!legs.length || !cam) return null;
    const mapped = legs.map((sl) => {
      const idx = Math.max(2, Math.floor((sl.pathPoints.length - 1) * 0.40));
      const p = sl.pathPoints[idx].clone().project(cam);
      return { index: sl.drawMeta.index, x: Math.round(rect.left + (p.x * 0.5 + 0.5) * rect.width), y: Math.round(rect.top + (-p.y * 0.5 + 0.5) * rect.height), dist: sl.pathPoints[idx].distanceTo(cam.position) };
    }).filter((m) => m.x > 60 && m.x < 1350 && m.y > 90 && m.y < 950);
      mapped.sort((a, b) => a.dist - b.dist);
      return mapped[0] || null;
    });
    expect(pt).not.toBeNull();

    // Plain stationary click anywhere along span opens single-item Gear Editor
    await page.mouse.click(pt.x, pt.y);
    await page.waitForTimeout(300);
    await expect(page.locator('#gear-editor')).toBeVisible();
    const initSel = await page.evaluate(() => {
      const st = window.__LIFTING_RUNTIME__.api.getState();
      return { sel: st.gear?.selection || [], origLens: (st.gear?.legs || []).map((l) => l.lengthM), origSwls: (st.gear?.legs || []).map((l) => l.swlT) };
    });
    expect(initSel.sel).toHaveLength(1);
    expect(initSel.sel[0].kind).toBe('sling');

    // Change length to 6.0 m and SWL to 25 t in inspector — ONLY selected item changes!
    await page.evaluate(() => {
      const ed = document.getElementById('gear-fields') || document.getElementById('gear-editor');
      const inputs = Array.from(ed.querySelectorAll('input[type="number"]'));
      const lenInp = inputs.find((el) => el.closest('div')?.parentElement?.textContent?.includes('Chiều dài'));
      const swlInp = inputs.find((el) => el.closest('div')?.textContent?.includes('SWL'));
      if (lenInp) { lenInp.value = '6.00'; lenInp.dispatchEvent(new Event('change', { bubbles: true })); }
      if (swlInp) { swlInp.value = '25.00'; swlInp.dispatchEvent(new Event('change', { bubbles: true })); }
    });
    await page.waitForTimeout(250);

    const afterSingle = await page.evaluate(() => {
      const legs = window.__LIFTING_RUNTIME__.api.getState().gear?.legs || [];
      return legs.map((l) => ({ lengthM: l.lengthM, swlT: l.swlT, diaMm: l.diaMm }));
    });
    const pickedIdx = initSel.sel[0].index;
    expect(afterSingle[pickedIdx].lengthM).toBeCloseTo(6.0, 2);
    expect(afterSingle[pickedIdx].swlT).toBeCloseTo(25.0, 1);
    expect(afterSingle[pickedIdx].diaMm).toBeGreaterThanOrEqual(28);
    afterSingle.slice(0, 4).forEach((l, i) => {
      if (i !== pickedIdx) {
        expect(l.lengthM === null || Math.abs(l.lengthM - 6.0) > 0.5).toBe(true);
        expect(l.swlT).toBe(12);
      }
    });

    // Click explicit tier sync button -> all 4 active lower legs synchronize
    await page.locator('#btn-sync-sling-tier').click();
    await page.waitForTimeout(250);
    const afterSync = await page.evaluate(() => window.__LIFTING_RUNTIME__.api.getState().gear?.legs.slice(0, 4).map((l) => ({ lengthM: l.lengthM, swlT: l.swlT })));
    afterSync.forEach((l) => {
      expect(l.lengthM).toBeCloseTo(6.0, 2);
      expect(l.swlT).toBeCloseTo(25.0, 1);
    });

    // Ctrl+Drag marquee box over quarter-point of leg -> selects via full-span polyline intersection
    await page.mouse.click(40, 200);
    await page.waitForTimeout(150);
    await page.keyboard.down('Control');
    await page.mouse.move(pt.x - 24, pt.y - 24);
    await page.mouse.down();
    await page.mouse.move(pt.x + 24, pt.y + 24, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.up('Control');
    await page.waitForTimeout(250);
    const marqueeSel = await page.evaluate(() => window.__LIFTING_RUNTIME__.api.getState().gear?.selection || []);
    expect(marqueeSel.some((s) => s.kind === 'sling' && s.role === 'leg')).toBe(true);
    expect(errors).toEqual([]);
  });

  test('2. SL-CHB65 360 swivel & sub-rigs, SL-HB65 integer 45-60deg slings, visual proof PNGs & PDF SSOT', async ({ page }) => {
    test.setTimeout(90000);
    const errors = await bootAppWithProbe(page, '?aaa_probe=1&lang=vi&cargo=container&iso=22G1&beam=container_spreader&stsFleet=hook_beam');
    await page.evaluate(() => {
      const d = document.getElementById('right-side-drawer');
      if (d?.classList.contains('drawer-closed')) document.getElementById('btn-toggle-drawer')?.click();
      document.querySelector('[data-testid="tab-beam"], [data-tab="beam"]')?.click();
    });
    await page.waitForSelector('#sts-fleet-family-select', { state: 'attached', timeout: 10000 });
    await page.evaluate(async () => {
      const rt = window.__LIFTING_RUNTIME__;
      const st = rt.api.getState();
      st.weight = 22;
      const sel = document.getElementById('sts-fleet-family-select');
      sel.value = 'hook_beam';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      const subSel = document.getElementById('sts-sub-rig-select');
      if (subSel) {
        subSel.value = 'ramshorn_basket';
        subSel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      await rt.api.rebuildCargoAndRig?.(false);
    });
    await page.waitForTimeout(700);

    // Verify telescopic size / flippers / twistlocks hidden, sub-rig & swivel visible, no 29m sky-shooting
    const chbState = await page.evaluate(() => {
      const cadSel = document.getElementById('sts-fleet-cad-select');
      const swWrap = document.getElementById('sts-ramshorn-swivel-wrap');
      const srWrap = document.getElementById('sts-sub-rig-wrap');
      const deps = window.__V997_DEPS__;
      const asmY = deps?.phy?.beams?.[0]?.x?.y ?? 99;
      return {
        cadHidden: cadSel ? cadSel.classList.contains('hidden') : true,
        swVisible: swWrap ? !swWrap.classList.contains('hidden') : false,
        srVisible: srWrap ? !srWrap.classList.contains('hidden') : false,
        beamCount: deps?.phy?.beams?.length || 0,
        asmY,
        hangerLens: (deps?.phy?.cables || []).filter((c) => c.role === 'hanger').map((c) => c.L0),
        legLens: (deps?.phy?.cables || []).filter((c) => c.role === 'leg').map((c) => c.L0)
      };
    });
    expect(chbState.cadHidden).toBe(true);
    expect(chbState.swVisible).toBe(true);
    expect(chbState.srVisible).toBe(true);
    expect(chbState.beamCount).toBe(3); // assembly + bar_neg + bar_pos
    expect(chbState.asmY).toBeLessThan(18);
    expect(chbState.hangerLens.every((l) => [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24].includes(l))).toBe(true);

    // Trigger live 90 deg Ramshorn swivel via preset button or applyLiveRamshornSwivel
    await page.evaluate(() => {
      const btn = document.querySelector('[data-ramshorn-preset="90"]');
      if (btn) btn.click();
      else window.GFX?.SpecialtyMeshes?.applyLiveRamshornSwivel?.({ state: window.__V997_DEPS__.state, phy: window.__V997_DEPS__.phy, deg: 90 });
    });
    await page.waitForTimeout(400);
    const swivelCheck = await page.evaluate(() => {
      const deps = window.__V997_DEPS__;
      const hCables = (deps?.phy?.cables || []).filter((c) => c.role === 'hanger');
      return {
        deg: deps.state.stsHookSwivelDeg,
        anchorXs: hCables.map((c) => Math.abs(c.a.local.x)),
        anchorZs: hCables.map((c) => Math.abs(c.a.local.z))
      };
    });
    expect(swivelCheck.deg).toBe(90);
    swivelCheck.anchorXs.forEach((ax) => expect(ax).toBeLessThan(0.02));
    swivelCheck.anchorZs.forEach((az) => expect(az).toBeCloseTo(0.314, 2));
    await page.evaluate(() => { if (document.body.classList.contains('drawer-open')) document.getElementById('btn-close-drawer')?.click(); });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${AUDIT_DIR}/01_sl_chb65_ramshorn_swivel_90deg.png` });

    // Switch to SL-HB65 Headblock & 40ft container via UI selects -> verify fixed frame & integer 45-62 deg slings
    await page.evaluate(async () => {
      if (!document.body.classList.contains('drawer-open')) document.getElementById('btn-toggle-drawer')?.click();
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
      const rt = window.__LIFTING_RUNTIME__; rt.api.getState().weight = 24;
      const famSel = document.getElementById('sts-fleet-family-select');
      if (famSel) { famSel.value = 'headblock'; famSel.dispatchEvent(new Event('change', { bubbles: true })); }
      const subSel = document.getElementById('sts-sub-rig-select');
      if (subSel) { subSel.value = 'ramshorn_spreader'; subSel.dispatchEvent(new Event('change', { bubbles: true })); }
      await rt.api.rebuildCargoAndRig?.(false);
    });
    await page.waitForTimeout(700);
    await page.evaluate(() => { if (document.body.classList.contains('drawer-open')) document.getElementById('btn-close-drawer')?.click(); });
    await page.waitForTimeout(250);
    const hbCheck = await page.evaluate(() => {
      const deps = window.__V997_DEPS__;
      const layout = deps?.phy?._qcLayout;
      return {
        asmY: deps?.phy?.beams?.[0]?.x?.y ?? 99,
        tier1Len: layout?.tier1?.lengthM,
        tier1Angle: layout?.tier1?.angleDeg,
        tier2Len: layout?.tier2?.lengthM
      };
    });
    expect(hbCheck.asmY).toBeLessThan(18);
    expect([2, 4, 6, 8, 10, 12]).toContain(hbCheck.tier1Len);
    expect(hbCheck.tier1Angle).toBeGreaterThanOrEqual(45);
    expect(hbCheck.tier1Angle).toBeLessThanOrEqual(62);
    await page.screenshot({ path: `${AUDIT_DIR}/02_sl_hb65_headblock_integer_slings.png` });

    // Verify live PDF Lift Plan Modal matches SSOT cleanly in English too
    await page.evaluate(() => { window.__LIFTING_RUNTIME__.api.getState().lang = 'en'; });
    await page.locator('#btn-menu-docs').click();
    await page.locator('#btn-open-liftplan').click();
    await expect(page.locator('#liftplan-modal')).toBeVisible();
    await page.waitForTimeout(350);
    const pdfHtml = await page.locator('#liftplan-report-container').innerHTML();
    expect(pdfHtml).toContain('within 350 kPa soil limit');
    expect(pdfHtml).toContain('crane boom/trolley transit');
    expect(pdfHtml).not.toContain('R = 14.0m');
    expect(errors).toEqual([]);
  });
});
