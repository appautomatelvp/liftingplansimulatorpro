// @purpose: Đầu dò 3D thời gian thực đọc trực tiếp Three.js Box3/Quaternion/WorldPos mỗi 5 frame (?aaa_probe=1, 0% overhead khi tắt)
import { evaluateSixAaaRules } from './AaaWatchdogRules.js';
import { captureDestructionQaSnapshot } from './AaaDestructionQaProbe.js';
import { createUniversalPhysicsOracle } from './AaaUniversalPhysicsOracle.js';
import { isStsOhfActive } from '../core/OhfSpecs.js';

function boxToPlain(b) {
  if (!b || b.isEmpty()) return null;
  return { minX: b.min.x, maxX: b.max.x, minY: b.min.y, maxY: b.max.y, minZ: b.min.z, maxZ: b.max.z };
}

function findByGearKind(scene, kind) {
  let found = null;
  scene?.traverse?.((o) => { if (!found && o.visible && o.userData?.gearKind === kind) found = o; });
  return found;
}

function polylineLen(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return null;
  let sum = 0;
  for (let i = 1; i < pts.length; i++) {
    sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z);
  }
  return sum;
}

function extractCables(phy, state) {
  const out = [];
  let maxShackleGapM = null;
  const isSts = state?.beamType === 'container_spreader';
  const isStsRigidDirect = isSts && (state.stsAttachMode || 'direct') !== 'cable';
  if (isStsRigidDirect) return { cables: out, brokenCount: 0, maxShackleGapM: null };
  const list = Array.isArray(phy?.cables) ? phy.cables : [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (!c) continue;
    // STS uppers are hidden internal headblock-to-spreader links (matches step_engine.js:866)
    if (isSts && c.role === 'upper') continue;
    const L0 = (Number.isFinite(c._liveL0) && c._liveL0 > 0.25) ? c._liveL0 : (Number(c.L0) || 0);
    const wA = c._liveA || c.wA || c.pA || (Array.isArray(c.xpbdNodes) ? c.xpbdNodes[0] : null);
    const wB = c._liveB || c.wB || c.pB || (Array.isArray(c.xpbdNodes) ? c.xpbdNodes[c.xpbdNodes.length - 1] : null);
    const chord = (wA && wB) ? Math.hypot(wB.x - wA.x, wB.y - wA.y, wB.z - wA.z) : L0;
    const arcLen = Number.isFinite(c._morphArcM) ? c._morphArcM : (polylineLen(c.xpbdNodes) ?? chord);
    if (!c.broken && c.wB && Array.isArray(c.xpbdNodes) && c.xpbdNodes.length >= 2) {
      const tip = c.xpbdNodes[c.xpbdNodes.length - 1];
      const gap = Math.hypot(tip.x - c.wB.x, tip.y - c.wB.y, tip.z - c.wB.z);
      if (Number.isFinite(gap)) maxShackleGapM = Math.max(maxShackleGapM ?? 0, gap);
    }
    out.push({ index: c.index ?? i, L0, chord, arcLen, tensionT: Number(c.tensionT) || 0, broken: Boolean(c.broken) });
  }
  return { cables: out, brokenCount: out.filter((c) => c.broken).length, maxShackleGapM };
}

export function installAaaSceneRealityWatchdog({ runtime, win = window, THREE }) {
  if (!win || !THREE) return null;
  const _box = new THREE.Box3(), _mBox = new THREE.Box3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  let active = false, frameIndex = 0, expectedJumpSamples = 0, stableStaticCount = 0;
  let prevSnap = null, lastSnap = null, origRender = null, hookedRenderer = null;
  const violations = [], tracker = { rupture: null }, ctx = { scenario: 'default', actOrPhase: 'idle' };
  const universalOracle = createUniversalPhysicsOracle({ THREE });

  const measureObject = (obj) => {
    if (!obj || !obj.visible) return null;
    obj.updateMatrixWorld(true);
    _box.makeEmpty();
    let lowestMesh = '';
    let lowestY = Infinity;
    const visit = (m) => {
      if (!m || !m.visible) return;
      if (/Center_of_Gravity|Tension_Force|CoGAxis|CogFace|Pad_Eye|Shackle_Hardware|Guide|Helper|Label|MaritimeTag|decal_/i.test(m.name || '')) return;
      if (m.isMesh && m.geometry) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox) {
          _mBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
          if (_mBox.min.y < lowestY) { lowestY = _mBox.min.y; lowestMesh = m.name || m.parent?.name || 'mesh'; }
          _box.union(_mBox);
        }
      }
      if (m.children) for (let i = 0; i < m.children.length; i++) visit(m.children[i]);
    };
    visit(obj);
    obj.getWorldPosition(_v);
    obj.getWorldQuaternion(_q);
    const plain = boxToPlain(_box);
    return plain ? { ...plain, lowestMesh, pos: [_v.x, _v.y, _v.z], quat: [_q.x, _q.y, _q.z, _q.w] } : null;
  };

  function extractRigs(scene, state, phy, cargoObj) {
    const fleet = scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    if (!fleet || !fleet.visible) return { rigs: [], lockedLift: null, rigBSusp: null };
    const rigs = [];
    const twCtrl = win.__SAFELIFT_TWISTLOCK_INTERLOCK__ || null;
    const tpPhys = win.__SAFELIFT_TRANSPORT_PHYSICS__ || null;
    const tpState = tpPhys?.getState?.() || null;

    for (const child of fleet.children) {
      if (!child.visible || !/^TransportRig_/.test(child.name || '')) continue;
      const id = child.name.replace('TransportRig_', '');
      const trailerBox = measureObject(child.getObjectByName(`TransportTrailerBody_${id}`));
      const tractorBox = measureObject(child.getObjectByName(`TransportTractorBody_${id}`));
      rigs.push({
        id,
        combinedBox: measureObject(child),
        trailerBox,
        tractorBox,
        kingpinGapM: (id === 'rigA' && tpState?.kingpinSeparationM != null) ? tpState.kingpinSeparationM : null,
        kingpinSheared: Boolean(tpState?.kingpinSheared),
        lockedTwistlockGapM: null, tipperPenetrationM: null, tractorTrailerPenM: null
      });
    }

    let lockedLift = null;
    const rigA = rigs.find((r) => r.id === 'rigA');
    const lockedCount = twCtrl?.getLockedCount?.('rigA') ?? 0;
    if (lockedCount >= 1 && rigA?.trailerBox && cargoObj && state?.transportMode && state.transportMode !== 'none') {
      const lifting = phy?.hoistSpeed > 0.01 || (phy?.hookTarget?.y || 0) > (phy?.hookPos?.y || 0) + 0.05;
      if (cargoObj.minY > rigA.trailerBox.maxY + 0.12 && lifting) {
        lockedLift = {
          rigId: 'rigA',
          trailerLiftM: Math.max(0, rigA.trailerBox.minY),
          trailerTiltDeg: Number(tpState?.trailerTiltDeg) || 0,
          redHazard: Boolean(tpState?.hazardActive || win.document?.querySelector?.('.transport-hazard-banner.active'))
        };
      }
    }

    let rigBSusp = null;
    const susp = tpPhys?.getSuspensionTelemetry?.();
    if (state?.transportMode === 'trailer_to_trailer' && susp?.rigB?.loadedSettled && susp?.rigA && (Number(state?.weight) || 0) >= 25) {
      rigBSusp = { heaveB: Math.abs(susp.rigB.heaveM || 0), heaveA: Math.abs(susp.rigA.heaveM || 0) };
    }
    return { rigs, lockedLift, rigBSusp };
  }

  function captureSnapshot() {
    const scene = win.sceneRenderer?.scene || null;
    if (!scene) return null;
    const state = runtime?.api?.getState?.() || runtime?.state || {};
    const phy = runtime?.api?.getPhy?.() || runtime?.phy || {};
    scene.updateMatrixWorld(true);

    const cargoNode = findByGearKind(scene, 'cargo');
    const spreaderNode = findByGearKind(scene, 'beam');
    const cargo = measureObject(cargoNode);
    const spreader = measureObject(spreaderNode);
    const { cables, brokenCount, maxShackleGapM } = extractCables(phy, state);
    const { rigs, lockedLift, rigBSusp } = extractRigs(scene, state, phy, cargo);

    const isSts = state.beamType === 'container_spreader';
    const isOhf = isSts && isStsOhfActive(state);
    const isDirect = isSts && (state.stsAttachMode || 'direct') === 'direct' && !isOhf;
    const cargoPos = phy.cargoPos ? [phy.cargoPos.x, phy.cargoPos.y, phy.cargoPos.z] : (cargo?.pos || [0, 0, 0]);
    const cargoVelY = Number(phy.cargoVel?.y) || 0;
    if (phy.cargoQuat) _e.setFromQuaternion(phy.cargoQuat, 'YXZ');
    const cargoTiltDeg = phy.cargoQuat ? Math.hypot(_e.x, _e.z) * (180 / Math.PI) : 0;
    const gc = Number(phy.groundClearance) || 0;
    stableStaticCount = (gc > 0.35 && Math.abs(cargoVelY) < 0.03 && brokenCount === 0 && !phy.freeFall && !state.poseLock) ? stableStaticCount + 1 : 0;

    let stsTwistlockBottomY = spreader ? spreader.minY : null;
    const suiteGrp = spreaderNode?.userData?.stsSuiteHandle?.group || null;
    if (isDirect && suiteGrp) {
      suiteGrp.updateMatrixWorld(true);
      _v.set(0, 0, 0).applyMatrix4(suiteGrp.matrixWorld);
      stsTwistlockBottomY = _v.y;
    }

    const totalCableT = cables.reduce((s, c) => s + (c.broken ? 0 : c.tensionT), 0);
    const expectedJump = expectedJumpSamples > 0;
    if (expectedJumpSamples > 0) expectedJumpSamples--;

    return {
      frameIndex, timeSec: (win.performance?.now?.() || Date.now()) / 1000, expectedJump,
      cargo, spreader, cargoPos, cargoVelY, cargoTiltDeg, groundClearance: gc,
      cables, brokenCableCount: brokenCount, rigs, isOhf,
      stsDirectLocked: isDirect && state.stsTwistlocksLocked !== false && gc > 0.02,
      stsDirectUnlocked: isDirect && state.stsTwistlocksLocked === false,
      stsTwistlockBottomY, stsBeamBottomY: isDirect ? stsTwistlockBottomY : (spreader?.minY ?? null),
      maxShackleGapM, cableOogPenM: null,
      isStaticSuspended: stableStaticCount >= 2 && Number(phy.totalHookLoadT) > 0,
      expectedTotalLoadT: (Number(state.weight) || 0) + (Number(phy.riggingMassT) || 0),
      measuredLiftLoadT: Number(phy.totalHookLoadT) || Number(phy.hookLoadT) || totalCableT,
      lockedTrailerLiftCheck: lockedLift, rigBSuspensionCheck: rigBSusp,
      destructionQa: captureDestructionQaSnapshot({ scene, state, cargoNode, cargoBox: cargo, THREE })
    };
  }

  function sampleNow(stepFrames = 1) {
    if (win.__SAFELIFT_DETERMINISTIC_STEP_MODE__) frameIndex += Math.max(1, stepFrames | 0);
    const snap = captureSnapshot();
    if (!snap) return [];
    const found = evaluateSixAaaRules(snap, prevSnap, ctx, tracker);
    const uFound = universalOracle.evaluate({ scene: win.sceneRenderer?.scene, state: runtime?.api?.getState?.() || runtime?.state || {}, phy: runtime?.api?.getPhy?.() || runtime?.phy || {}, snap, ctx, win });
    for (const v of found) violations.push(v);
    for (const v of uFound) violations.push(v);
    prevSnap = snap; lastSnap = snap;
    return found.concat(uFound);
  }

  function start(opts = {}) {
    if (opts.scenario) ctx.scenario = opts.scenario;
    if (opts.actOrPhase) ctx.actOrPhase = opts.actOrPhase;
    const sr = win.sceneRenderer;
    if (sr && typeof sr.render === 'function' && hookedRenderer !== sr) {
      origRender = sr.render.bind(sr);
      hookedRenderer = sr;
      sr.render = function wrappedAaaRender(...args) {
        const res = origRender(...args);
        if (active && !win.__SAFELIFT_DETERMINISTIC_STEP_MODE__ && (++frameIndex % 5 === 0)) sampleNow();
        return res;
      };
    }
    active = true;
    expectedJumpSamples = Math.max(expectedJumpSamples, 2);
    return true;
  }

  function stop() {
    active = false;
    if (hookedRenderer && origRender) {
      hookedRenderer.render = origRender;
      hookedRenderer = null; origRender = null;
    }
  }

  const api = {
    start, stop, isActive: () => active, sampleNow, getLastSnapshot: () => lastSnap,
    setContext: (next = {}) => Object.assign(ctx, next),
    markExpectedJump: (samples = 2) => { expectedJumpSamples = Math.max(expectedJumpSamples, samples); },
    getReport: () => ({ active, frameIndex, violationCount: violations.length, violations: violations.slice(), context: { ...ctx } }),
    resetReport: () => { violations.length = 0; frameIndex = 0; prevSnap = null; tracker.rupture = null; stableStaticCount = 0; expectedJumpSamples = 2; universalOracle.reset(); }
  };

  win.__SAFELIFT_AAA_WATCHDOG__ = api;
  if (/[?&]aaa_probe=1(?:&|$)/.test(String(win.location?.search || ''))) {
    start({ scenario: 'url_probe', actOrPhase: 'boot' });
    import('./AaaSubMeshAndJointAuditor.js').then((m) => m.installAaaSubMeshAndJointAuditor?.({ runtime, win, THREE })).catch(() => {});
    import('./V82DualMeasurementProbe.js').then((m) => { win.__SAFELIFT_V82_DUAL_PROBE__ = m; }).catch(() => {});
  }
  return api;
}
