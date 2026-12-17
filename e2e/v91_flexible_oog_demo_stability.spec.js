// @purpose: Kiểm định E2E cố định 1/60s (1920x1080) khóa cứng 5 bất biến Cinema Demo 8 Hồi & tua nhanh HUD (Act 1->4->5->2->6->Esc) cho tổ hợp Cáp mềm + Dầm ngáng (Modular_Spreader & H_Beam) + Flat Rack 42P3 OOG + 2 Xe Rơ-moóc (SafeLift3D v9.1)
import { test, expect } from '@playwright/test';

async function bootstrapV91DemoPage(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/safelift-demo-theme\.mp3|Failed to load resource/i.test(m.text())) errors.push(m.text());
  });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.route('**/*.mp3', (route) => route.abort());
  await page.route('**/src/sim/library/modules/MainAnimationLoop.js*', async (route) => {
    const resp = await route.fetch();
    const body = (await resp.text()).replace('export function runAnimateFrame(deps) {', 'export function runAnimateFrame(deps) { if (typeof window !== "undefined") window.__V91_ANIMATE_DEPS__ = deps;');
    await route.fulfill({ response: resp, body });
  });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__LIFTING_RUNTIME__?.transportPanel && window.SafeLiftDemo?.start && window.__V91_ANIMATE_DEPS__?.stepPhysicsEngine), null, { timeout: 30000 });
  await page.waitForTimeout(300);
  return errors;
}

async function setupKillerCombo(page, beamType, { underSizeTrap = false } = {}) {
  await page.evaluate(({ bt, trap }) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    window.SafeLiftDemo?.stop?.({ restore: false });
    window.__ISO_SELECTOR_API__?.applyIsoSelection?.('42P3');
    st.oogHasCargo = true;
    const selBeam = document.getElementById('sel-beam-type');
    if (selBeam) { selBeam.value = bt; selBeam.dispatchEvent(new Event('change', { bubbles: true })); }
    st.beamType = bt; st.transportMode = 'trailer_to_trailer';
    st.transportTrailerAId = 'FLATBED_STD_40FT'; st.transportTrailerBId = 'FLATBED_STD_40FT';
    st.transportSeed = 101; st.cogX = 0; st.cogY = 0; st.cogZ = 0;
    rt.api.rebuildCargoAndRig?.(true);
    rt.transportPanel?.syncAll?.({ resetCargoPose: true });
    window.SafeLiftUnifiedPhysics?.reset?.();
    window.resetToInitialPreLiftState?.();
    if (trap && st.gear) {
      st.wllPerLeg = 4; st.cornerProtectors = false;
      (st.gear.uppers || []).forEach((u) => { if (u) { u.swlT = 4; u.mblT = 20; } });
      (st.gear.legs || []).forEach((l) => { if (l) { l.swlT = 4; l.mblT = 20; } });
      (phy?.cables || []).forEach((c) => { if (c) { c.swlT = 4; c.mblT = 20; } });
    }
  }, { bt: beamType, trap: underSizeTrap });
  await page.waitForFunction(() => Boolean(window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup')?.userData?.transportLoaded), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(300);
}

/** Runs N deterministic 1/60s frames or full 8-Act timeline while auditing all 5 invariants on EVERY frame. */
async function stepAndAuditFrames(page, { maxFrames = 9000, startDemo = true, stopAtEnd = false } = {}) {
  return page.evaluate(async ({ limit, doStart, doStop }) => {
    const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
    const sr = window.sceneRenderer, ad = window.__V91_ANIMATE_DEPS__;
    const dt = 1 / 60;
    const realRaf = window.requestAnimationFrame;
    const realPerfNow = performance.now.bind(performance);
    let simMs = realPerfNow();
    window.requestAnimationFrame = () => 0;
    performance.now = () => simMs;

    const violations = [];
    let maxHookY = 0, maxSpeedAct1To5 = 0, maxHorizOffsetAct1To5 = 0;
    let maxActReached = 0, act6CutObserved = false, liftBeforeUnlockViolation = false;
    let prevCargo = null, prevOog = null, prevBeams = [], cachedOogGrp = null;

    const getOogWorldPos = () => {
      const bridge = window.SafeLiftUnifiedPhysics?.getBridge?.();
      if (window.SafeLiftUnifiedPhysics?.isControlling?.() && bridge?.bodyIds?.has('oog_payload')) {
        const tf = bridge.getTransform('oog_payload');
        if (tf?.position) return { x: tf.position.x, y: tf.position.y, z: tf.position.z };
      }
      if (phy.oogState && (phy.oogState.status === 'falling' || phy.oogState.status === 'grounded') && phy.oogState.worldPos) {
        return { x: phy.oogState.worldPos.x, y: phy.oogState.worldPos.y, z: phy.oogState.worldPos.z };
      }
      const oogGrp = (cachedOogGrp && cachedOogGrp.parent) ? cachedOogGrp : (cachedOogGrp = sr?.scene?.getObjectByName?.('flatRackOogCargo'));
      if (oogGrp) {
        oogGrp.updateWorldMatrix(true, false);
        const meta = oogGrp.userData?.oogMeta;
        const lx = Number(meta?.offsetX) || 0, ly = Number(meta?.centerY) || 0, lz = Number(meta?.offsetZ) || 0, e = oogGrp.matrixWorld.elements;
        return { x: e[0] * lx + e[4] * ly + e[8] * lz + e[12], y: e[1] * lx + e[5] * ly + e[9] * lz + e[13], z: e[2] * lx + e[6] * ly + e[10] * lz + e[14] };
      }
      return phy.cargoPos ? { x: phy.cargoPos.x, y: phy.cargoPos.y, z: phy.cargoPos.z } : { x: 0, y: 0, z: 0 };
    };

    const frameCtx = { camera: sr?.camera, controls: sr?.controls, scene: sr?.scene, envManager: window.envManager, state: st, phy, deferCamera: true };
    let framesRun = 0;
    try {
      if (doStart) await window.SafeLiftDemo.start(0);
      for (let f = 0; f < limit; f++) {
        if (!window.SafeLiftDemo.isActive()) break;
        simMs += dt * 1000;
        window.SafeLiftDemo.onFrame(dt, frameCtx);
        if (!window.SafeLiftDemo.isActive()) break;
        ad.stepPhysicsEngine();
        window.SafeLiftDestructionFx?.step?.(dt, { state: st, phy, scene: sr?.scene });
        ad.updateSceneAndTelemetry();
        framesRun++;

        const actIdx = window.SafeLiftDemo.getCurrentChapterIndex?.() ?? 0;
        const actNum = actIdx + 1;
        if (actNum > maxActReached) maxActReached = actNum;

        const cPos = { x: phy.cargoPos?.x || 0, y: phy.cargoPos?.y || 0, z: phy.cargoPos?.z || 0 };
        const oPos = getOogWorldPos();
        const bList = (phy.beams || []).map((b) => ({ x: b?.x?.x || 0, y: b?.x?.y || 0, z: b?.x?.z || 0, v: b?.v ? Math.hypot(b.v.x, b.v.y, b.v.z) : 0 }));
        const hookY = Math.max(Number(phy.hookPos?.y) || 0, Number(phy.hookTarget?.y) || 0);
        if (hookY > maxHookY) maxHookY = hookY;

        const brokenCount = (phy.cables || []).filter((c) => Boolean(c?.broken)).length
          + (st.gear?.legs || []).filter((l) => Boolean(l?.broken)).length
          + (st.gear?.uppers || []).filter((u) => Boolean(u?.broken)).length;
        if (actNum === 6 && brokenCount > 0) act6CutObserved = true;

        const vCargo = Math.max(
          phy.cargoVel ? Math.hypot(phy.cargoVel.x, phy.cargoVel.y, phy.cargoVel.z) : 0,
          prevCargo ? Math.hypot(cPos.x - prevCargo.x, cPos.y - prevCargo.y, cPos.z - prevCargo.z) / dt : 0
        );
        const vOog = prevOog ? Math.hypot(oPos.x - prevOog.x, oPos.y - prevOog.y, oPos.z - prevOog.z) / dt : 0;
        let vBeamMax = 0, beamHorizMax = 0;
        for (let i = 0; i < bList.length; i++) {
          const prevB = prevBeams[i];
          const vb = Math.max(bList[i].v, prevB ? Math.hypot(bList[i].x - prevB.x, bList[i].y - prevB.y, bList[i].z - prevB.z) / dt : 0);
          if (vb > vBeamMax) vBeamMax = vb;
          const hd = Math.hypot(bList[i].x - cPos.x, bList[i].z - cPos.z);
          if (hd > beamHorizMax) beamHorizMax = hd;
        }
        const oogHoriz = Math.hypot(oPos.x - cPos.x, oPos.z - cPos.z);

        const twA = window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getState?.()?.rigs?.A;
        const cornersA = twA?.locks ? Object.values(twA.locks) : [];
        const all4UnlockedA = !twA || (twA.status === 'UNLOCKED' && cornersA.every((c) => c.status === 'UNLOCKED'));
        const H = Number(st.H) || 2.591;
        const deckAY = Number(twA?.deckY ?? st.transportSupportY ?? 1.45);
        const liftedOffA = actNum >= 2 && actNum <= 3 && Math.abs(cPos.z - (twA?.rigPos?.[2] || 0)) < 1.2 && (cPos.y - H * 0.5) > deckAY + 0.10;
        if (liftedOffA && !all4UnlockedA) {
          liftBeforeUnlockViolation = true;
          if (violations.length < 12) violations.push({ f, actNum, rule: 'UNLOCK_BEFORE_LIFT', statusA: twA?.status });
        }

        if (actNum <= 5) {
          const peakV = Math.max(vCargo, vOog, vBeamMax);
          const peakH = Math.max(oogHoriz, beamHorizMax);
          if (peakV > maxSpeedAct1To5) maxSpeedAct1To5 = peakV;
          if (peakH > maxHorizOffsetAct1To5) maxHorizOffsetAct1To5 = peakH;
          if (brokenCount > 0 && violations.length < 12) violations.push({ f, actNum, rule: 'EARLY_CABLE_SNAP', brokenCount });
          if (peakV > 6.5 && violations.length < 12) violations.push({ f, actNum, rule: 'CATAPULT_SPEED', vCargo: +vCargo.toFixed(2), vOog: +vOog.toFixed(2), vBeamMax: +vBeamMax.toFixed(2) });
          if (peakH > 2.5 && violations.length < 12) violations.push({ f, actNum, rule: 'CATAPULT_OFFSET', oogHoriz: +oogHoriz.toFixed(2), beamHorizMax: +beamHorizMax.toFixed(2) });
          if (hookY > 22.0 && violations.length < 12) violations.push({ f, actNum, rule: 'HOOK_CEILING_22M', hookY: +hookY.toFixed(2) });
          if (phy.oogState?.strapsBroken && violations.length < 12) violations.push({ f, actNum, rule: 'EARLY_OOG_LASH_SNAP' });
        }
        prevCargo = cPos; prevOog = oPos; prevBeams = bList;
      }
      if (doStop && window.SafeLiftDemo.isActive()) window.SafeLiftDemo.stop({ restore: true });
    } finally {
      window.__V91_SIM_CLOCK_MS__ = simMs;
      window.requestAnimationFrame = realRaf;
      performance.now = realPerfNow;
    }
    return { framesRun, maxActReached, act6CutObserved, liftBeforeUnlockViolation, maxHookY: +maxHookY.toFixed(3), maxSpeedAct1To5: +maxSpeedAct1To5.toFixed(3), maxHorizOffsetAct1To5: +maxHorizOffsetAct1To5.toFixed(3), violations };
  }, { limit: maxFrames, doStart: startDemo, doStop: stopAtEnd });
}

test.describe('SafeLift3D v9.1 — Cinema Demo Stability: Flexible Beams + Flat Rack 42P3 OOG + 2 Trailers', () => {
  test.setTimeout(180000);

  for (const beamType of ['spreader', 'frame']) {
    test(`1. Full 8-Act Cinema Demo (${beamType === 'spreader' ? 'Modular_Spreader' : 'H_Beam'} + 42P3 OOG + trailer_to_trailer) holds all 5 invariants`, async ({ page }) => {
      const errors = await bootstrapV91DemoPage(page);
      await setupKillerCombo(page, beamType, { underSizeTrap: beamType === 'spreader' });
      const res = await stepAndAuditFrames(page, { maxFrames: 9000, startDemo: true, stopAtEnd: true });
      expect(res.framesRun, `${beamType} full run`).toBeGreaterThanOrEqual(8400);
      expect(res.maxActReached, `${beamType} reached Act 8`).toBe(8);
      expect(res.violations, `${beamType} violations: ${JSON.stringify(res.violations)}`).toEqual([]);
      expect(res.liftBeforeUnlockViolation, `${beamType} 4/4 Rig A unlocked before lift`).toBe(false);
      expect(res.maxHookY, `${beamType} hookY <= 22.0m`).toBeLessThanOrEqual(22.0);
      expect(res.maxSpeedAct1To5, `${beamType} v <= 6.5 m/s`).toBeLessThanOrEqual(6.5);
      expect(res.maxHorizOffsetAct1To5, `${beamType} offset <= 2.5m`).toBeLessThanOrEqual(2.5);
      expect(res.act6CutObserved, `${beamType} intentional 1-sling cut in Act 6`).toBe(true);
      expect(errors).toEqual([]);
    });
  }

  test('2. HUD Scrubbing (Act 1 -> Act 4 -> Act 5 -> Act 2 -> Act 6 -> Esc) stays 100% stable & restores cleanly', async ({ page }) => {
    const errors = await bootstrapV91DemoPage(page);
    await setupKillerCombo(page, 'spreader');

    await page.click('[data-dock-demo]');
    await expect(page.locator('#demo-cinema-hud')).toHaveClass(/is-visible/, { timeout: 10000 });
    const pills = page.locator('#demo-cinema-hud .demo-chapter-pill');
    await expect(pills).toHaveCount(8);

    const scrubOrder = [0, 3, 4, 1, 5]; // Act 1 -> Act 4 -> Act 5 -> Act 2 -> Act 6
    for (const chIdx of scrubOrder) {
      await pills.nth(chIdx).click();
      const res = await stepAndAuditFrames(page, { maxFrames: 300, startDemo: false, stopAtEnd: false });
      expect(res.violations, `Scrub to Act ${chIdx + 1}: ${JSON.stringify(res.violations)}`).toEqual([]);
      expect(res.maxHookY, `Scrub Act ${chIdx + 1} hookY`).toBeLessThanOrEqual(22.0);
    }

    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-cinema-hud')).not.toHaveClass(/is-visible/, { timeout: 6000 });

    const postEsc = await page.evaluate(() => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const brokenCables = (phy.cables || []).filter((c) => Boolean(c?.broken)).length
        + (st.gear?.legs || []).filter((l) => Boolean(l?.broken)).length
        + (st.gear?.uppers || []).filter((u) => Boolean(u?.broken)).length;
      return {
        demoActive: Boolean(window.SafeLiftDemo?.isActive?.()), brokenCables,
        cogX: Math.abs(Number(st.cogX) || 0), cogZ: Math.abs(Number(st.cogZ) || 0),
        damagePct: Number(phy.damagePct) || 0, strapsBroken: Boolean(phy.oogState?.strapsBroken)
      };
    });
    expect(postEsc).toEqual({ demoActive: false, brokenCables: 0, cogX: 0, cogZ: 0, damagePct: 0, strapsBroken: false });
    expect(errors).toEqual([]);
  });
});
