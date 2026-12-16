// @purpose: Bộ đo kép chẩn đoán Pha 5B.3 trên Chromium thật (không sửa ngưỡng Oracle): đo (i) Collider×Collider, (ii) Mesh×Mesh, (iii) Lệch Collider↔Mesh cho toàn bộ cụm U1 & dump body/joint/authority cho U3 -> auto_memory/V82_DUAL_PROBE_DIAGNOSTIC.md
import { test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { createMulberry32 } from '../src/core/StochasticScenarioEngine.js';

const DEFAULT_TARGET_SEEDS = [1, 2, 3, 4, 5, 8, 9, 10, 12, 13, 14, 19, 21, 101, 102, 107];
const TARGET_SEEDS = process.env.PROBE_SEEDS
  ? process.env.PROBE_SEEDS.split(',').map((n) => Number(n.trim())).filter(Number.isFinite)
  : DEFAULT_TARGET_SEEDS;
const CARGO_POOL = [
  { kind: 'iso', id: '22G1', isIso: true, lenFt: 20 }, { kind: 'iso', id: '42G1', isIso: true, lenFt: 40 },
  { kind: 'iso', id: '45G1', isIso: true, lenFt: 40 }, { kind: 'iso', id: '22T6', isIso: true, lenFt: 20 },
  { kind: 'iso', id: '42P3', isIso: true, lenFt: 40, oog: true }, { kind: 'iso', id: '22P3', isIso: true, lenFt: 20, oog: true },
  { kind: 'iso', id: '42P0', isIso: true, lenFt: 40, oog: true }, { kind: 'iso', id: '42U1', isIso: true, lenFt: 40, oog: true },
  { kind: 'proj', id: 'crate', isIso: false, lenFt: 20 }, { kind: 'proj', id: 'pipe', isIso: false, lenFt: 40 },
  { kind: 'proj', id: 'transformer', isIso: false, lenFt: 20 }, { kind: 'proj', id: 'car', isIso: false, lenFt: 20 }
];
const BEAMS = [
  { id: 'container_spreader', stsMode: 'direct', label: 'STS_Direct' },
  { id: 'container_spreader', stsMode: 'cable', label: 'STS_Cable' },
  { id: 'frame', stsMode: 'cable', label: 'H_Beam' },
  { id: 'spreader', stsMode: 'cable', label: 'Modular_Spreader' },
  { id: 'lifting_beam', stsMode: 'cable', label: 'Lifting_Beam' },
  { id: 'basket', stsMode: 'cable', label: 'Basket_Spreader' },
  { id: 'none', stsMode: 'cable', label: 'Bridle_Sling' }
];
const ACTIONS = ['cut_1_leg', 'cut_2_legs', 'free_drop_35m', 'slam_beam_down', 'jammed_twistlock_lift', 'wind_gust_eccentric_cog'];

function buildSeedSpec(seed) {
  const rng = createMulberry32(seed * 7919 + 131);
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const cargo = pick(CARGO_POOL);
  const validBeams = cargo.isIso ? BEAMS : BEAMS.filter((b) => !(b.id === 'container_spreader' && b.stsMode === 'direct'));
  const beam = pick(validBeams);
  const ctxPool = cargo.isIso
    ? (cargo.lenFt === 40 && cargo.id !== '22T6' ? ['none', 'trailer_to_ground', 'trailer_to_trailer', 'tipper_40ft'] : ['none', 'trailer_to_ground', 'trailer_to_trailer'])
    : ['none', 'trailer_to_ground'];
  const context = pick(ctxPool);
  let action = pick(ACTIONS);
  if (action === 'jammed_twistlock_lift' && (!cargo.isIso || context === 'none')) action = 'wind_gust_eccentric_cog';
  if ((action === 'cut_1_leg' || action === 'cut_2_legs') && beam.id === 'container_spreader' && beam.stsMode === 'direct') action = 'slam_beam_down';
  return { seed, cargo, beam, context, action, cogX: +((rng() * 2 - 1) * 0.55).toFixed(2), cogZ: +((rng() * 2 - 1) * 0.22).toFixed(2), jamCount: rng() < 0.55 ? 1 : 2 };
}

test('Pha 5B.3 — Dual Collider-vs-Mesh U1 Probe & U3 Authority Dump (14 target seeds)', async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript(() => { window.__SAFELIFT_DETERMINISTIC_STEP_MODE__ = true; });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/app/?aaa_probe=1&lang=vi', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__LIFTING_RUNTIME__?.api && window.__LIFTING_RUNTIME__?.transportPanel && window.__SAFELIFT_AAA_WATCHDOG__ && window.__SAFELIFT_V82_DUAL_PROBE__ && window.__ISO_SELECTOR_API__), null, { timeout: 25000 });
  await page.waitForFunction(() => { const s = document.getElementById('app-loading-screen'); return !s || getComputedStyle(s).display === 'none' || parseFloat(getComputedStyle(s).opacity) < 0.05; }, null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => { window.SafeLiftAudio?.setMuted?.(true); window.simAudio?.setMuted?.(true); });

  const results = [];
  for (const seed of TARGET_SEEDS) {
    const spec = buildSeedSpec(seed);
    await page.evaluate((sp) => {
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState();
      window.SafeLiftDemo?.stop?.({ restore: true });
      st.windSpeed = 0; st.cogX = 0; st.cogZ = 0; st.oogHasCargo = Boolean(sp.cargo.oog); st.oogCargoStyle = 'crate';
      if (sp.cargo.isIso) window.__ISO_SELECTOR_API__?.applyIsoSelection?.(sp.cargo.id);
      else { st.isoCode = ''; st.cargoType = sp.cargo.id; st.weight = sp.cargo.id === 'transformer' ? 28 : (sp.cargo.id === 'car' ? 2.4 : 14); }
      st.beamType = sp.beam.id;
      st.stsTwistlocksLocked = true;
      if (sp.beam.id === 'container_spreader') st.stsAttachMode = sp.beam.stsMode;
      st.transportMode = sp.context === 'tipper_40ft' ? 'trailer_to_ground' : sp.context;
      if (sp.context === 'tipper_40ft') st.transportTrailerAId = 'CONTAINER_TIPPER_40FT';
      else if (sp.context !== 'none') {
        const tid = sp.cargo.isIso ? (sp.cargo.lenFt === 20 ? 'SKELETON_20FT_2AXLE' : 'SKELETON_40FT_STRAIGHT') : 'FLATBED_STD_40FT';
        st.transportTrailerAId = tid; st.transportTrailerBId = tid;
      }
      rt.api.rebuildCargoAndRig?.(true);
      rt.transportPanel?.syncAll?.({ resetCargoPose: true });
      window.SafeLiftUnifiedPhysics?.reset?.();
    }, spec);

    await page.waitForFunction((sp) => {
      const sc = window.sceneRenderer?.scene, up = window.SafeLiftUnifiedPhysics?.getDiagnostics?.();
      const warmOk = !up || up.warmReady || up.controlling;
      const fleet = sc?.getObjectByName?.('SafeLiftTransportFleetGroup');
      const trOk = sp.context === 'none' || Boolean(fleet?.userData?.transportLoaded);
      const cargo = sc?.getObjectByName?.('Cargo_Payload_Root');
      let isoOk = !sp.cargo.isIso;
      if (sp.cargo.isIso && cargo) cargo.traverse((o) => { if (o.userData?._isoGlbLoaded === true && o.userData?._isoCode === sp.cargo.id) isoOk = true; });
      return warmOk && trOk && isoOk;
    }, spec, { timeout: 10000 }).catch(() => {});

    await page.evaluate((sp) => {
      const rt = window.__LIFTING_RUNTIME__, phy = rt.api.getPhy();
      if (phy) { phy.simFrame = 0; phy.windTime = 0; }
      window.resetToInitialPreLiftState?.();
      if (sp.beam.id !== 'container_spreader') window.relieveCableOverstretch?.({ rising: false, margin: 0.01, persistToState: true });
      if (phy?.sparkGroup) { while (phy.sparkGroup.children.length) phy.sparkGroup.remove(phy.sparkGroup.children[0]); }
    }, spec);
    await page.waitForFunction(() => {
      const up = window.SafeLiftUnifiedPhysics?.getDiagnostics?.();
      return !up || up.warmReady || up.controlling;
    }, null, { timeout: 5000 }).catch(() => {});

    const diag = await page.evaluate((sp) => {
      let s = (sp.seed * 9973 + 7) >>> 0;
      Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const rt = window.__LIFTING_RUNTIME__, st = rt.api.getState(), phy = rt.api.getPhy();
      const wd = window.__SAFELIFT_AAA_WATCHDOG__, probe = window.__SAFELIFT_V82_DUAL_PROBE__, flab = window.__SAFELIFT_FAILURE_LAB__;
      wd.resetReport(); wd.start({ scenario: `probe_${sp.seed}`, actOrPhase: `${sp.cargo.id}_${sp.beam.label}_${sp.action}` });
      st.poseLock = false; phy._setDownActive = false;
      if (sp.context !== 'none' && sp.action !== 'jammed_twistlock_lift') window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.setAllRigLocks?.('A', false, { trailerMinY: 0 });
      const hoistNeed = sp.action === 'free_drop_35m' ? 3.5 : (sp.action === 'cut_1_leg' || sp.action === 'cut_2_legs' ? 3.0 : (sp.action === 'slam_beam_down' ? 1.8 : 0));
      if (hoistNeed > 0 && phy.hookTarget) {
        rt.api.pretensionRig?.(); phy.hookTarget.y += hoistNeed; phy.autoHoistActive = true;
        for (let i = 0; i < 80; i++) rt.api.stepPhysicsEngine?.(1 / 60);
      }
      rt.api.updateSceneAndTelemetry?.(); wd.markExpectedJump(2);

      let worstU1 = null, firstU3 = null, u1Count = 0, u3Count = 0;
      const stepN = (n) => {
        for (let i = 0; i < n; i++) {
          rt.api.stepPhysicsEngine?.(1 / 60);
          window.SafeLiftDestructionFx?.step?.(1 / 60, { state: st, phy, scene: window.sceneRenderer?.scene });
          if (i % 5 === 4) {
            rt.api.updateSceneAndTelemetry?.();
            window.sceneRenderer?.scene?.updateMatrixWorld?.(true);
            const found = wd.sampleNow(5) || [];
            const bridge = window.SafeLiftUnifiedPhysics?.getBridge?.() || null;
            for (const v of found) {
              if (v.ruleId === 'AAA-U1') {
                u1Count++;
                const mt = String(v.measuredValue || '').match(/pen=([0-9.]+)mm/);
                const penMm = mt ? Number(mt[1]) : 0;
                if (!worstU1 || penMm > worstU1.meshPenMm) {
                  worstU1 = {
                    frame: v.frameIndex, measuredRaw: v.measuredValue,
                    ...probe.measureDualU1Diagnostics({ scene: window.sceneRenderer?.scene, bridge, entityA: v.objectsInvolved[0], entityB: v.objectsInvolved[1], meshPenMm: penMm })
                  };
                }
              } else if (v.ruleId === 'AAA-U3') {
                u3Count++;
                if (!firstU3) firstU3 = { frame: v.frameIndex, ...probe.dumpU3AuthorityState({ win: window, state: st, phy, bridge, violation: v }) };
              }
            }
          }
        }
      };

      if (sp.action === 'cut_1_leg') { flab?.runScenario?.('snap_max_load', { immediate: true }); stepN(55); }
      else if (sp.action === 'cut_2_legs') { flab?.runScenario?.('snap_max_load', { immediate: true }); stepN(18); flab?.runScenario?.('snap_max_load', { immediate: true }); stepN(42); }
      else if (sp.action === 'free_drop_35m') { flab?.runScenario?.('free_fall_drop', { immediate: true }); stepN(55); }
      else if (sp.action === 'slam_beam_down') { if (phy.hookTarget) { phy.hookTarget.y = Math.max(0.4, (phy.cargoPos?.y || 1.3) - 0.8); phy.autoHoistActive = true; } stepN(55); }
      else if (sp.action === 'jammed_twistlock_lift') {
        const tw = window.__SAFELIFT_TWISTLOCK_INTERLOCK__;
        ['FL', 'FR', 'RL', 'RR'].forEach((c, idx) => tw?.toggleRigLock?.('A', idx < sp.jamCount, { cornerId: c, trailerMinY: 0 }));
        if (phy.hookTarget) { phy.hookTarget.y += 2.2; phy.autoHoistActive = true; }
        stepN(55);
      } else {
        st.windSpeed = 19.2; st.cogX = sp.cogX; st.cogZ = sp.cogZ;
        if (phy.hookTarget) { phy.hookTarget.y += 2.4; phy.autoHoistActive = true; }
        stepN(55);
      }
      stepN(120);
      return { seed: sp.seed, cargo: sp.cargo.id, beam: sp.beam.label, context: sp.context, action: sp.action, u1Count, u3Count, worstU1, firstU3 };
    }, spec);
    results.push(diag);
  }

  const md = [
    '# SAFELIFT3D v8.2 — BẢNG ĐO KÉP COLLIDER↔MESH (AAA-U1) & DUMP TRẠNG THÁI (AAA-U3) — PHA 5B.3',
    '', `- **Thời điểm đo:** ${new Date().toISOString()} · **Chế độ:** \`deterministicStepMode = true\` (Intel Arc 1920×1080)`, '',
    '## 1. Bảng Đo Kép AAA-U1: (i) Collider×Collider vs (ii) Mesh×Mesh vs (iii) Lệch Collider↔Mesh', '',
    '| Seed | Tổ hợp | Mẫu U1 | Cặp vật thể | (i) Collider×Collider (mm) | (ii) Mesh×Mesh Oracle (mm) | (iii) Lệch Collider↔Mesh A/B (mm) | Phân loại nguyên nhân |',
    '| :---: | :--- | :---: | :--- | :---: | :---: | :---: | :--- |',
    ...results.map((r) => {
      const u = r.worstU1;
      if (!u) return `| #${r.seed} | ${r.cargo} / ${r.beam} / ${r.context} / \`${r.action}\` | 0 | — | 0.0 | 0.0 | — | ✅ PASS (0 U1) |`;
      const fmtAx = (ax) => ax ? `dX(${ax.dMinX}/${ax.dMaxX}) dY(${ax.dMinY}/${ax.dMaxY}) dZ(${ax.dMinZ}/${ax.dMaxZ})` : 'N/A';
      return `| #${r.seed} | ${r.cargo} / ${r.beam} / ${r.context} / \`${r.action}\` | ${r.u1Count} | \`${u.entityA} × ${u.entityB}\` | ${u.colliderPenMm ?? 'N/A'} (man=${u.manifoldDepthMm ?? 'N/A'}) | **${u.meshPenMm}** | A:${u.colliderVsMeshOffsetMm.a ?? 'N/A'} [${fmtAx(u.axisDiffMm?.a)}] / B:${u.colliderVsMeshOffsetMm.b ?? 'N/A'} [${fmtAx(u.axisDiffMm?.b)}] | **\`${u.classification}\`** |`;
    }),
    '', '## 2. Dump Trạng Thái Body / Joint / Authority tại Frame Cảnh Báo AAA-U3', '',
    '| Seed | Tổ hợp | Mẫu U3 | Cảnh báo Oracle | Authority / Mode / Reason | Body (type / sleep / mass) | Joints sống | Broken / Live Legs |',
    '| :---: | :--- | :---: | :--- | :--- | :--- | :--- | :--- |',
    ...results.filter((r) => r.firstU3 || r.seed === 4 || r.seed >= 101).map((r) => {
      const d = r.firstU3;
      if (!d) return `| #${r.seed} | ${r.cargo} / ${r.beam} / \`${r.action}\` | 0 | — | — | — | — | ✅ PASS (0 U3) |`;
      const bStr = d.cargoBody ? `t=${d.cargoBody.bodyType}, sleep=${d.cargoBody.isSleeping}, m=${d.cargoBody.massKg}kg, vy=${d.cargoBody.linvel?.y?.toFixed?.(2)}` : `NO_RAPIER_BODY (phyVy=${d.phyCargoVel?.y})`;
      return `| #${r.seed} | ${r.cargo} / ${r.beam} / \`${r.action}\` | ${r.u3Count} | \`${d.measured}\` | \`${d.authority}\` / \`${d.unifiedMode}\` / \`${d.eventReason}\` (poseLock=${d.poseLock}, ff=${d.freeFall}, stsLock=${d.stsTwistlocksLocked}) | ${bStr} | ${d.liveJoints.length} (${d.liveJoints.slice(0, 4).join(',')}) | brk=${d.brokenLegs.length} / live=${d.liveLegsCount} |`;
    })
  ].join('\n') + '\n';
  const outPath = path.resolve(process.cwd(), 'auto_memory', 'archive', 'V82_DUAL_PROBE_DIAGNOSTIC.md');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, md, 'utf8');
  console.log(md);
});
