// @purpose: Kiểm chứng thực chiến v7.4 Ma trận Demo thuần vật lý 6 dầm × 4 bối cảnh + 3 nút Failure Lab 1 chạm & Reset 100% ở 1920x1080 (Intel Arc GPU)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'test-results', 'v74_physics_demo');

async function bootApp(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`CONSOLE_ERROR: ${m.text()}`); });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__SAFELIFT_AAA_WATCHDOG__ && window.__SAFELIFT_AAA_AUDITOR__ && window.__SAFELIFT_FAILURE_LAB__ && window.SafeLiftDemo), null, { timeout: 25000 });
  await page.evaluate(() => { window.SafeLiftAudio?.setMuted?.(true); window.simAudio?.setMuted?.(true); });
  return errors;
}

async function runBeamContextDemo(page, { beamType, stsAttachMode = 'direct', transportMode, isoCode = '42G1', trailerId = 'SKELETON_40FT_STRAIGHT', chapterIdx = 2, stepFrames = 115, shotFile = null }) {
  await page.evaluate(({ beamType: b, stsAttachMode: sm, transportMode: tm, isoCode: iso, trailerId: tid }) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
    window.SafeLiftDemo?.stop?.({ restore: true }); window.resetToInitialPreLiftState?.();
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.(iso);
    st.beamType = b; if (b === 'container_spreader') st.stsAttachMode = sm;
    st.transportMode = tm; if (tm !== 'none') { st.transportTrailerAId = tid; st.transportTrailerBId = tid; }
    rt.api.rebuildCargoAndRig?.(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    window.resetToInitialPreLiftState?.();
    if (b !== 'container_spreader') window.relieveCableOverstretch?.({ rising: false, margin: 0.010, persistToState: true });
  }, { beamType, stsAttachMode, transportMode, isoCode, trailerId });

  await page.waitForTimeout(transportMode !== 'none' ? 550 : 180);
  await page.evaluate(async ({ ch, frames }) => {
    const wd = window.__SAFELIFT_AAA_WATCHDOG__;
    wd.resetReport(); wd.start({ scenario: 'v74_demo', actOrPhase: `ch_${ch}` });
    await window.SafeLiftDemo?.start?.(0);
    window.SafeLiftDemo?.jumpToChapter?.(ch); wd.markExpectedJump(ch);
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    for (let i = 0; i < frames; i++) {
      window.SafeLiftDemo?.onFrame?.(1 / 60, { state: st, phy, camera: window.sceneRenderer?.camera, controls: window.sceneRenderer?.controls, deferCamera: true });
      rt.api.stepPhysicsEngine?.(1 / 60);
    }
    rt.api.updateSceneAndTelemetry?.(); window.sceneRenderer?.render?.();
  }, { ch: chapterIdx, frames: stepFrames });
  await page.waitForTimeout(120);

  const audit = await page.evaluate(() => {
    const aud = window.__SAFELIFT_AAA_AUDITOR__, st = window.__LIFTING_RUNTIME__.api.getState(), phy = window.__LIFTING_RUNTIME__.api.getPhy();
    const trA = st.transportMode !== 'none' ? aud.auditTrailerCargoSubMeshClearance() : { maxPenetrationMm: 0 };
    const hw = aud.auditHardwareBearingContacts(), wd = window.__SAFELIFT_AAA_WATCHDOG__?.getReport?.() || { violationCount: 0, violations: [] };
    const liveCables = (phy.cables || []).filter((c) => c && !c.broken && c._liveA && c._liveB && (c._liveL0 || c.L0) > 0.25);
    const ratios = liveCables.map((c) => c._liveA.distanceTo(c._liveB) / (c._liveL0 || c.L0));
    const maxUtil = liveCables.reduce((m, c) => Math.max(m, (Number(c.tensionT) || 0) / Math.max(0.5, Number(c.swlT) || 15)), 0);
    const cargoBottomY = phy.cargoPos ? (phy.cargoPos.y - (Number(st.H) || 2.591) * 0.5) : 0;
    const clearanceM = +(Number(phy.groundClearance) || 0).toFixed(3);
    const ch2Btn = document.querySelectorAll('#demo-chapters-row .demo-chapter-pill')[1]?.textContent || '';
    const upperDbg = (phy.cables || []).filter((c) => c?.role === 'upper').map((c) => ({ T: +(c.tensionT || 0).toFixed(2), upT: +(phy.upperTensions?.[c.index] || 0).toFixed(2), swl: c.swlT, gSwl: st.gear?.uppers?.[c.index]?.swlT, angD: Boolean(c._angleDanger), typ: st.gear?.uppers?.[c.index]?.type || st.slingType }));
    return {
      controlMode: window.SafeLiftDemo?.getTraitRunner?.()?.getPhysicsAdapter?.()?.getControlMode?.() || 'unknown',
      trailerPenMm: +(trA?.maxPenetrationMm || 0).toFixed(2), hwViolations: hw?.flaggedCount || 0,
      hwDetails: (hw?.flagged || []).map((f) => `${f.pair}:pin=${f.pinToHoleErrorMm},chk=${f.cheekPenetrationMm},gap=${f.gapMm},${f.note}`),
      wdViolations: wd.violationCount || 0, wdDetails: (wd.violations || []).slice(0, 2),
      minTautRatio: ratios.length ? +Math.min(...ratios).toFixed(4) : 1, maxUtil: +maxUtil.toFixed(3),
      cargoBottomY: +cargoBottomY.toFixed(3), liftAboveTrailerM: clearanceM, stsLocked: Boolean(st.stsTwistlocksLocked), ch2Btn, upperDbg
    };
  });

  if (shotFile) { fs.mkdirSync(OUT_DIR, { recursive: true }); await page.screenshot({ path: path.join(OUT_DIR, shotFile) }); }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(140);
  const afterEsc = await page.evaluate(() => {
    const st = window.__LIFTING_RUNTIME__.api.getState(), phy = window.__LIFTING_RUNTIME__.api.getPhy();
    return { demoActive: Boolean(window.SafeLiftDemo?.isActive?.()), brokenCount: (phy.cables || []).filter((c) => c?.broken).length, debris: window.SafeLiftDestructionFx?.getDiagnostics?.()?.sling?.chainHalfLinksCount || 0, transportMode: st.transportMode, beamType: st.beamType };
  });
  return { audit, afterEsc };
}

test.describe.configure({ mode: 'parallel' });

test.describe('SafeLift3D v7.4 — 6 Beams x 4 Contexts Physics Demo & Failure Lab (1920x1080)', () => {
  test('1. Matrix A: modular_spreader (yard + cable event), lifting_beam (trailer_to_ground) & basket_spreader (trailer_to_ground)', async ({ page }) => {
    const errors = await bootApp(page);
    const r1 = await runBeamContextDemo(page, { beamType: 'spreader', transportMode: 'none', isoCode: '22G1' });
    // Trigger open-yard WIND_AND_CABLE_EVENT and verify v7.3B rupture debris + Esc 100% clean heal
    const cableEv = await page.evaluate(async () => {
      await window.SafeLiftDemo?.start?.(0);
      const runner = window.SafeLiftDemo?.getTraitRunner?.();
      const res = runner?.getPhysicsAdapter?.()?.triggerOpenYardCableEvent?.();
      const fx = window.SafeLiftDestructionFx?.getDiagnostics?.()?.sling;
      window.SafeLiftDemo?.stop?.({ restore: true });
      const fxAfter = window.SafeLiftDestructionFx?.getDiagnostics?.()?.sling;
      return { res, eventsBefore: fx?.eventsCount || 0, eventsAfter: fxAfter?.eventsCount || 0 };
    });
    const r2 = await runBeamContextDemo(page, { beamType: 'lifting_beam', transportMode: 'trailer_to_ground', isoCode: '42G1' });
    const r3 = await runBeamContextDemo(page, { beamType: 'basket', transportMode: 'trailer_to_ground', isoCode: '22G1', trailerId: 'SKELETON_20FT_2AXLE', shotFile: 'v74_demo_basket_trailer.png' });
    console.log('[v74-MatrixA]', JSON.stringify({ spreaderYard: r1.audit, cableEv, liftingBeam: r2.audit, basket: r3.audit }));
    for (const r of [r1, r2, r3]) {
      expect(r.audit.controlMode).toBe('hook_driven_physics');
      expect(r.audit.trailerPenMm).toBeLessThanOrEqual(2.5);
      expect(r.audit.hwViolations).toBe(0);
      expect(r.audit.wdViolations).toBe(0);
      expect(r.afterEsc.demoActive).toBe(false);
      expect(r.afterEsc.brokenCount).toBe(0);
    }
    expect(r3.audit.minTautRatio).toBeGreaterThanOrEqual(0.99);
    expect(r3.audit.liftAboveTrailerM).toBeGreaterThanOrEqual(0.20);
    expect(r3.audit.maxUtil).toBeLessThanOrEqual(1.0);
    expect(r3.audit.ch2Btn).not.toMatch(/STS/i);
    expect(cableEv.res?.cut).toBe(true);
    expect(cableEv.eventsBefore).toBeGreaterThanOrEqual(1);
    expect(cableEv.eventsAfter).toBe(0);
    expect(errors).toEqual([]);
  });

  test('2. Matrix B: h_beam (trailer_to_trailer), sts_spreader direct SOP (trailer_to_trailer) & bridle_sling (ground_to_trailer)', async ({ page }) => {
    const errors = await bootApp(page);
    const r1 = await runBeamContextDemo(page, { beamType: 'frame', transportMode: 'trailer_to_trailer', isoCode: '42G1', chapterIdx: 2, stepFrames: 115, shotFile: 'v74_demo_hbeam_transfer.png' });
    const r2 = await runBeamContextDemo(page, { beamType: 'container_spreader', stsAttachMode: 'direct', transportMode: 'trailer_to_trailer', isoCode: '42G1', chapterIdx: 1, stepFrames: 300, shotFile: 'v74_demo_sts_port_sop.png' });
    const r3 = await runBeamContextDemo(page, { beamType: 'none', transportMode: 'ground_to_trailer', isoCode: '22G1', trailerId: 'SKELETON_20FT_2AXLE', chapterIdx: 2, stepFrames: 100 });
    console.log('[v74-MatrixB]', JSON.stringify({ hBeam: r1.audit, stsSop: r2.audit, bridle: r3.audit }));
    expect(r1.audit.controlMode).toBe('hook_driven_physics');
    expect(r1.audit.minTautRatio).toBeGreaterThanOrEqual(0.99);
    expect(r1.audit.liftAboveTrailerM).toBeGreaterThanOrEqual(0.20);
    expect(r1.audit.ch2Btn).not.toMatch(/STS/i);
    expect(r2.audit.controlMode).toBe('sts_direct_sop');
    expect(Math.abs(r2.audit.liftAboveTrailerM)).toBeLessThanOrEqual(0.02);
    expect(r2.audit.stsLocked).toBe(true);
    expect(r3.audit.controlMode).toBe('hook_driven_physics');
    for (const r of [r1, r2, r3]) {
      expect(r.audit.trailerPenMm).toBeLessThanOrEqual(2.5);
      expect(r.audit.hwViolations).toBe(0);
      expect(r.audit.wdViolations).toBe(0);
      expect(r.afterEsc.demoActive).toBe(false);
      expect(r.afterEsc.brokenCount).toBe(0);
    }
    expect(errors).toEqual([]);
  });

  test('3. Failure Lab 1-Tap (Snap Max-Load, Free-Fall Drop, Jammed RR) + Popover Screenshot + 100% Reset', async ({ page }) => {
    const errors = await bootApp(page);
    // Open yard: Jammed RR MUST be disabled
    const yardCheck = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      st.transportMode = 'none'; st.beamType = 'spreader'; st.slingType = 'chain';
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('22G1');
      rt.api.rebuildCargoAndRig?.(true); window.resetToInitialPreLiftState?.();
      window.__SAFELIFT_FAILURE_LAB__?.syncUi?.();
      return { jammedEnabledOnYard: window.__SAFELIFT_FAILURE_LAB__?.isJammedEnabled?.() };
    });
    expect(yardCheck.jammedEnabledOnYard).toBe(false);

    // 3A. Snap Max-Load Sling + Reset
    const snapRes = await page.evaluate(() => {
      const res = window.__SAFELIFT_FAILURE_LAB__.runScenario('snap_max_load', { immediate: true });
      const fx = window.SafeLiftDestructionFx?.getDiagnostics?.()?.sling;
      window.resetToInitialPreLiftState?.();
      const fxAfter = window.SafeLiftDestructionFx?.getDiagnostics?.()?.sling;
      return { res, brokenEvents: fx?.eventsCount || 0, resetEvents: fxAfter?.eventsCount || 0 };
    });
    expect(snapRes.res.ok).toBe(true);
    expect(snapRes.brokenEvents).toBeGreaterThanOrEqual(1);
    expect(snapRes.resetEvents).toBe(0);

    // 3B. Free-Fall Drop Test on Crate -> shatter + Reset 100%
    const fallRes = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      st.cargoType = 'crate'; st.isoCode = ''; st.L = 4.0; st.W = 2.2; st.H = 2.0; st.weight = 4.5; st.beamType = 'none';
      rt.api.rebuildCargoAndRig?.(true); window.resetToInitialPreLiftState?.();
      const res = window.__SAFELIFT_FAILURE_LAB__.runScenario('free_fall_drop', { immediate: true });
      for (let i = 0; i < 120; i++) { rt.api.stepPhysicsEngine?.(1 / 60); window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene }); }
      const shattered = Boolean(window.SafeLiftDestructionFx?.getDiagnostics?.()?.crate?.shattered);
      window.resetToInitialPreLiftState?.();
      const shatteredAfter = Boolean(window.SafeLiftDestructionFx?.getDiagnostics?.()?.crate?.shattered);
      return { res, shattered, shatteredAfter };
    });
    expect(fallRes.res.ok).toBe(true);
    expect(fallRes.shattered).toBe(true);
    expect(fallRes.shatteredAfter).toBe(false);

    // 3C. Jammed Corner RR on Trailer + Open More popover screenshot (0px overlap check)
    await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42G1');
      st.beamType = 'spreader'; st.transportMode = 'trailer_to_ground'; st.transportTrailerAId = 'SKELETON_40FT_STRAIGHT';
      rt.api.rebuildCargoAndRig?.(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      window.resetToInitialPreLiftState?.(); window.__SAFELIFT_FAILURE_LAB__?.syncUi?.();
    });
    await page.click('#btn-dock-more');
    await page.waitForTimeout(180);
    await page.evaluate(() => { window.__LIFTING_RUNTIME__.api.updateSceneAndTelemetry?.(); window.__SAFELIFT_SMART_DOCK__?.positionDockAboveBottomBar?.(); });
    await page.waitForTimeout(40);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(OUT_DIR, 'v74_failure_lab_popover.png') });
    const jamRes = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, phy = rt.api.getPhy();
      const uppers = (phy.cables || []).filter((c) => c && !c.broken && c.role === 'upper' && c._liveA && c._liveB);
      const upperSags = uppers.map((c) => +((c._renderedMidY - 0.5 * (c._liveA.y + c._liveB.y))).toFixed(4));
      window.setLanguage?.('en');
      const enBeamMassTxt = document.getElementById('v-beam-mass')?.textContent || '';
      window.setLanguage?.('vi');
      const pop = document.getElementById('dock-more-popover')?.getBoundingClientRect();
      const dock = document.getElementById('bottom-dock-bar')?.getBoundingClientRect();
      const smart = document.getElementById('sl-smart-rigging-dock')?.getBoundingClientRect();
      const overlap = Boolean((pop && dock && pop.bottom > dock.top + 2) || (pop && smart && pop.bottom > smart.top + 2));
      const enabled = window.__SAFELIFT_FAILURE_LAB__?.isJammedEnabled?.();
      const res = window.__SAFELIFT_FAILURE_LAB__.runScenario('jammed_corner_rr');
      const locks = window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.()?.rigs?.A?.locks || {};
      const rrLocked = locks.RR?.status === 'LOCKED' || locks.RR?.status === 'LOCKING';
      const flUnlocked = locks.FL?.status === 'UNLOCKED' || locks.FL?.status === 'UNLOCKING';
      window.resetToInitialPreLiftState?.();
      return { upperSags, enBeamMassTxt, overlap, enabled, res, rrLocked, flUnlocked };
    });
    console.log('[v74-FailureLab]', JSON.stringify({ yardCheck, snapRes, fallRes, jamRes }));
    expect(jamRes.upperSags.length).toBeGreaterThanOrEqual(2);
    for (const sag of jamRes.upperSags) expect(sag).toBeLessThan(-0.05);
    expect(jamRes.enBeamMassTxt).toMatch(/Tare:/);
    expect(jamRes.overlap).toBe(false);
    expect(jamRes.enabled).toBe(true);
    expect(jamRes.res.ok).toBe(true);
    expect(jamRes.rrLocked).toBe(true);
    expect(jamRes.flUnlocked).toBe(true);
    expect(errors).toEqual([]);
  });
});
