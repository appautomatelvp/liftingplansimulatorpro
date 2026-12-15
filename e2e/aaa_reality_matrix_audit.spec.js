// @purpose: Kiểm toán 3D Thực Tế v7.3 Chặng 1 — Tách 3 bài độc lập (Nhóm A: 17 Moóc, Nhóm B: 6 Dầm, Nhóm C: Demo 6×4) ghi shard riêng chống ghi đè
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { TRAILER_ROLE_META, isTrailerCompatibleWithCargo } from '../src/core/TransportCompatibilityMatrix.js';

const APP_URL = 'http://127.0.0.1:5178/app/?aaa_probe=1';
const SHARD_DIR = path.resolve('test-results/v73_audit_shards');
const MACRO_DIR = path.resolve('test-results/v73_macro_audit');

const MANDATORY_GROUP_A_SHOTS = new Set([
  'GOOSENECK_40FT_HC::42G1',
  'PORT_BOMB_CART_45FT::42G1',
  'ISO_TANK_20FT_DROPFRAME::22T6',
  'SKELETON_40FT_STRAIGHT::42G1',
  'PORT_ROLL_TRAILER_RORO::42G1'
]);

const ISO_SAMPLES = [
  { code: '22G1', lenM: 6.058, isTank: false },
  { code: '42G1', lenM: 12.192, isTank: false },
  { code: '45G1', lenM: 13.716, isTank: false },
  { code: '22T6', lenM: 6.058, isTank: true },
  { code: '22P3', lenM: 6.058, isTank: false },
  { code: '42P3', lenM: 12.192, isTank: false }
];

const SIX_BEAMS = [
  { label: 'modular_spreader', beamType: 'spreader', iso: '42G1' },
  { label: 'lifting_beam', beamType: 'lifting_beam', iso: '42G1' },
  { label: 'h_beam', beamType: 'frame', iso: '42G1' },
  { label: 'sts_spreader_direct', beamType: 'container_spreader', stsMode: 'direct', iso: '42G1' },
  { label: 'sts_spreader_cable', beamType: 'container_spreader', stsMode: 'cable', iso: '42P3' },
  { label: 'bridle_sling', beamType: 'none', iso: '22G1' },
  { label: 'basket_spreader', beamType: 'basket', iso: '22G1' }
];

const DEMO_MATRIX = [
  { label: 'modular_spreader', beamType: 'spreader', context: 'none', iso: '42G1' },
  { label: 'modular_spreader', beamType: 'spreader', context: 'trailer_to_ground', iso: '42G1' },
  { label: 'lifting_beam', beamType: 'lifting_beam', context: 'ground_to_trailer', iso: '42G1' },
  { label: 'lifting_beam', beamType: 'lifting_beam', context: 'trailer_to_trailer', iso: '42G1' },
  { label: 'h_beam', beamType: 'frame', context: 'trailer_to_trailer', iso: '42G1' },
  { label: 'h_beam', beamType: 'frame', context: 'none', iso: '42G1' },
  { label: 'sts_spreader', beamType: 'container_spreader', context: 'trailer_to_trailer', iso: '42G1' },
  { label: 'sts_spreader', beamType: 'container_spreader', context: 'none', iso: '42G1' },
  { label: 'bridle_sling', beamType: 'none', context: 'trailer_to_ground', iso: '22G1' },
  { label: 'basket_spreader', beamType: 'basket', context: 'ground_to_trailer', iso: '22G1' }
];

function writeShardOnly(fileName, payload) {
  fs.mkdirSync(SHARD_DIR, { recursive: true });
  fs.writeFileSync(path.join(SHARD_DIR, fileName), JSON.stringify(payload, null, 2), 'utf8');
}

async function bootAuditPage(page) {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => document.body.classList.contains('app-ready') && Boolean(window.__SAFELIFT_AAA_AUDITOR__), null, { timeout: 35000 });
  await page.locator('#btn-close-drawer').click().catch(() => {});
  await page.waitForTimeout(260);
}

test.describe.configure({ mode: 'parallel' });

test.describe('v7.3 Chặng 1 — 3-Shard Reality Audit (Group A Trailers, Group B 6-Beam Joints, Group C Demo 6x4)', () => {
  test('Group A: 17 Trailers (ISO + Project) x Containers 20/40/45ft/Tank/FlatRack', async ({ page }) => {
    test.setTimeout(180_000);
    await bootAuditPage(page);
    const trailers = Object.entries(TRAILER_ROLE_META).filter(([, m]) => m.topLiftCapable);
    const trailerRows = [], shots = [];

    for (const [tid, meta] of trailers) {
      const allowed = ISO_SAMPLES.filter((s) => isTrailerCompatibleWithCargo(tid, s.lenM, { isIsoContainer: true, isoCode: s.code, isTank: s.isTank, isFlatRack: /^22P|^42P/.test(s.code) }));
      const cases = allowed.length ? allowed.map((s) => ({ kind: 'iso', code: s.code })) : [{ kind: 'project', code: 'crate_4m' }];
      for (const c of cases) {
        await page.evaluate(({ tId, cCase }) => {
          const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
          if (cCase.kind === 'iso') window.__ISO_SELECTOR_API__?.applyIsoSelection?.(cCase.code);
          else { st.cargoType = 'crate'; st.isoCode = null; st.L = 4.2; st.W = 2.2; st.H = 2.0; st.weight = 18; rt.api.rebuildCargoAndRig?.(true); }
          st.transportMode = 'trailer_to_ground'; st.transportTrailerAId = tId; st.transportTractorAId = null;
          rt.transportPanel?.syncAll?.({ resetCargoPose: true });
        }, { tId: tid, cCase: c });
        await page.waitForFunction((tId) => {
          const f = window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
          return Boolean(f?.userData?.transportLoaded && String(f?.userData?._transportStamp || '').includes(tId));
        }, tid, { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(160);
        await page.evaluate(() => window.sceneRenderer?.render?.());
        const res = await page.evaluate(() => window.__SAFELIFT_AAA_AUDITOR__?.auditTrailerCargoSubMeshClearance?.('A'));
        if (!res || res.skipped) continue;
        let shotRel = null;
        const mustSnap = MANDATORY_GROUP_A_SHOTS.has(`${tid}::${res.isoCode || c.code}`);
        if (res.hasPenetration || res.maxTwErrMm > 5.0 || mustSnap) {
          const fname = `A_${tid}_${res.isoCode || c.code}.png`.replace(/[^a-zA-Z0-9_.-]/g, '_');
          shotRel = `test-results/v73_macro_audit/${fname}`;
          await page.evaluate((hasW) => window.__SAFELIFT_AAA_AUDITOR__?.focusMacroCameraOn?.(hasW ? 'worst_trailer_penetration' : 'trailer_front_corner'), Boolean(res.worstPoint));
          await page.waitForTimeout(50);
          fs.mkdirSync(MACRO_DIR, { recursive: true });
          await page.screenshot({ path: path.join(MACRO_DIR, fname) });
          await page.evaluate(() => window.__SAFELIFT_AAA_AUDITOR__?.clearMacroCamera?.());
          shots.push(shotRel);
        }
        trailerRows.push({ ...res, fleetGroup: meta.liftCapability, shot: shotRel });
        console.log(`[AAA-Step] GroupA ${tid}x${res.isoCode} penY=${res.maxPenYmm}mm penH=${res.maxPenHorizMm}mm twErr=${res.maxTwErrMm}mm`);
      }
    }
    writeShardOnly('group_A.json', { trailerRows, shots });
    expect(trailerRows.length).toBeGreaterThan(20);
  });

  test('Group B: 6 Beam Types Hardware Joints (pinToHole, cheekPen, STS seatingPad, MasterLink)', async ({ page }) => {
    test.setTimeout(150_000);
    await bootAuditPage(page);
    const beamRows = [], shots = [];
    for (const b of SIX_BEAMS) {
      await page.evaluate((cfg) => {
        const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
        st.transportMode = 'none'; rt.transportPanel?.syncAll?.({ resetCargoPose: false });
        window.__ISO_SELECTOR_API__?.applyIsoSelection?.(cfg.iso);
        st.beamType = cfg.beamType;
        if (cfg.beamType === 'container_spreader') { st.stsAttachMode = cfg.stsMode || 'direct'; st.stsFleetFamily = 'twin_sts'; }
        rt.api.rebuildCargoAndRig?.(true); window.resetToInitialPreLiftState?.(); window.SafeLiftUnifiedPhysics?.reset?.();
      }, b);
      await page.waitForTimeout(300);

      await page.evaluate(() => { const rt = window.__LIFTING_RUNTIME__; rt.api.pretensionRig?.(); for (let i = 0; i < 45; i++) rt.api.stepPhysicsEngine?.(1 / 60); window.sceneRenderer?.render?.(); });
      beamRows.push({ beamLabel: b.label, phase: 'check_lift', ...(await page.evaluate(() => window.__SAFELIFT_AAA_AUDITOR__?.auditHardwareBearingContacts?.())) });

      await page.evaluate(() => { const rt = window.__LIFTING_RUNTIME__, p = rt.api.getPhy(); if (p?.hookTarget) p.hookTarget.y += 2.0; for (let i = 0; i < 90; i++) rt.api.stepPhysicsEngine?.(1 / 60); window.sceneRenderer?.render?.(); });
      const lift2m = await page.evaluate(() => window.__SAFELIFT_AAA_AUDITOR__?.auditHardwareBearingContacts?.());
      beamRows.push({ beamLabel: b.label, phase: 'lift_2m', ...lift2m });

      fs.mkdirSync(MACRO_DIR, { recursive: true });
      for (const t of ['hook_masterlink', 'beam_shackle', 'cargo_padeye_shackle']) {
        if (t === 'beam_shackle' && b.beamType === 'none') continue;
        if (t === 'cargo_padeye_shackle' && b.label === 'sts_spreader_direct') continue;
        const fname = `B_${b.label}_${t}.png`;
        await page.evaluate((x) => window.__SAFELIFT_AAA_AUDITOR__?.focusMacroCameraOn?.(x), t);
        await page.waitForTimeout(50);
        await page.screenshot({ path: path.join(MACRO_DIR, fname) });
        shots.push(`test-results/v73_macro_audit/${fname}`);
      }
      await page.evaluate(() => window.__SAFELIFT_AAA_AUDITOR__?.clearMacroCamera?.());
      console.log(`[AAA-Step] GroupB ${b.label} flagged=${lift2m?.flaggedCount}/${lift2m?.pairCount}`);
    }
    writeShardOnly('group_B.json', { beamRows, shots });
    expect(beamRows.length).toBe(SIX_BEAMS.length * 2);
  });

  test('Group C: Demo Choreography Matrix (6 Beam Types x 4 Contexts)', async ({ page }) => {
    test.setTimeout(150_000);
    await bootAuditPage(page);
    const demoRows = [], shots = [];
    for (const m of DEMO_MATRIX) {
      await page.evaluate((cfg) => {
        const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
        rt.demo?.stop?.();
        window.__ISO_SELECTOR_API__?.applyIsoSelection?.(cfg.iso);
        st.beamType = cfg.beamType;
        if (cfg.beamType === 'container_spreader') { st.stsAttachMode = 'direct'; st.stsFleetFamily = 'twin_sts'; }
        st.transportMode = cfg.context; st.transportTrailerAId = null; st.transportTractorAId = null;
        rt.api.rebuildCargoAndRig?.(true); rt.transportPanel?.syncAll?.({ resetCargoPose: true });
        window.__SAFELIFT_AAA_WATCHDOG__?.resetReport?.();
        window.__SAFELIFT_AAA_WATCHDOG__?.setContext?.({ scenario: `v73_${cfg.label}_${cfg.context}`, actOrPhase: 'demo' });
        rt.demo?.start?.();
      }, m);
      await page.waitForTimeout(2100);
      const mid = await page.evaluate(() => {
        const rt = window.__LIFTING_RUNTIME__, phy = rt.api.getPhy();
        const wd = window.__SAFELIFT_AAA_WATCHDOG__?.getReport?.() || { violations: [], frameIndex: 0 };
        const hw = window.__SAFELIFT_AAA_AUDITOR__?.auditHardwareBearingContacts?.() || { cablePenetrations: [], flagged: [] };
        return {
          frames: wd.frameIndex, violationCount: wd.violations.length,
          rules: [...new Set(wd.violations.map((v) => v.ruleId))], sampleVal: wd.violations[0]?.measuredValue || '',
          cablePens: hw.cablePenetrations || [], hwFlagged: (hw.flagged || []).length,
          hwSample: hw.flagged?.[0] ? `${hw.flagged[0].pair}(${hw.flagged[0].note || `gap=${hw.flagged[0].gapMm}`})` : '',
          maxTiltDeg: +(Math.abs(Number(phy?.tiltDeg) || 0)).toFixed(1)
        };
      });
      await page.evaluate(() => window.__SAFELIFT_AAA_AUDITOR__?.focusMacroCameraOn?.('overview'));
      const fname = `C_${m.label}_${m.context}.png`, shotRel = `test-results/v73_macro_audit/${fname}`;
      fs.mkdirSync(MACRO_DIR, { recursive: true });
      await page.screenshot({ path: path.join(MACRO_DIR, fname) });
      await page.evaluate(() => { window.__SAFELIFT_AAA_AUDITOR__?.clearMacroCamera?.(); window.__LIFTING_RUNTIME__?.demo?.stop?.(); });
      await page.waitForTimeout(200);
      shots.push(shotRel);
      const abnormalSway = mid.maxTiltDeg > 25;
      const notes = [mid.rules.length ? `WD:${mid.rules.join(',')}(${mid.sampleVal})` : '', mid.hwFlagged ? `HW_flag:${mid.hwFlagged} ${mid.hwSample}` : '', abnormalSway ? `Tilt:${mid.maxTiltDeg}°` : ''].filter(Boolean).join(' | ');
      demoRows.push({ beamLabel: m.label, context: m.context, ...mid, abnormalSway, notes, shot: shotRel });
      console.log(`[AAA-Step] GroupC ${m.label}x${m.context} wd=${mid.violationCount} cPen=${mid.cablePens.length} tilt=${mid.maxTiltDeg}deg`);
    }
    writeShardOnly('group_C.json', { demoRows, shots });
    expect(demoRows.length).toBe(DEMO_MATRIX.length);
  });
});
