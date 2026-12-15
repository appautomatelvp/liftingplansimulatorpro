// @purpose: Đồng bộ 1:1 chiều dài L0, tọa độ neo localAnchorA/B từ phy.cables sang Rapier3D RopeJoint (khắc phục ngược upper_0/upper_1) và đẩy ngược vị trí dây căng/chùng/đứt (tipU/tipL rơi theo trọng lực) ra Three.js
import * as THREE from 'three';
import { enforceCablePolylineArcLength } from './CableArcLengthGuard.js';

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _qTmp = new THREE.Quaternion();
const _qBodyInv = new THREE.Quaternion();
const _vLocal = new THREE.Vector3();
export { syncShacklesToLiveAnchors } from './UnifiedShackleSync.js';

function mapEndToBodyId(end, phy, bridge, hasBeam) {
  const kind = end?.kind;
  if (kind === 'hook') return 'hook_block';
  if (kind === 'body') {
    if (!hasBeam) return 'hook_block';
    const simBeams = Array.isArray(phy?.beams) ? phy.beams : [];
    if (simBeams.length > 1) {
      let idx = end.body ? simBeams.indexOf(end.body) : -1;
      if (idx < 0 && end.id) idx = simBeams.findIndex((b) => b && b.id === end.id);
      const id = `spreader_beam_${idx >= 0 ? idx : 0}`;
      if (bridge?.bodyIds?.has(id)) return id;
    }
    return bridge?.bodyIds?.has('spreader_beam') ? 'spreader_beam' : (bridge?.beamBodyIds?.[0] || 'hook_block');
  }
  return 'cargo';
}

function worldToBodyLocal(bridge, bodyId, worldPt) {
  const tf = bridge.getTransform(bodyId);
  _qBodyInv.set(tf.quaternion.x, tf.quaternion.y, tf.quaternion.z, tf.quaternion.w).invert();
  _vLocal.set(worldPt.x - tf.position.x, worldPt.y - tf.position.y, worldPt.z - tf.position.z).applyQuaternion(_qBodyInv);
  return { x: _vLocal.x, y: _vLocal.y, z: _vLocal.z };
}

function resolveEndLocalAnchor(end, bridge, bodyId, worldPt) {
  if (end?.kind === 'body' && end.local && Number.isFinite(end.local.x) && Number.isFinite(end.local.y) && Number.isFinite(end.local.z)) {
    const loc = { x: end.local.x, y: end.local.y, z: end.local.z };
    const checkW = bridge.localToWorld(bodyId, loc);
    if (Math.hypot(checkW.x - worldPt.x, checkW.y - worldPt.y, checkW.z - worldPt.z) < 0.15) return loc;
  }
  return worldToBodyLocal(bridge, bodyId, worldPt);
}

function normalizeSymmetricSpreaderAnchors(specs) {
  const uppers = specs.filter((s) => s.role === 'upper' && s.bodyB === 'spreader_beam');
  if (uppers.length === 2 && Math.abs(uppers[0].restLengthM - uppers[1].restLengthM) < 0.02) {
    const diffX = Math.abs(Math.abs(uppers[0].localAnchorB.x) - Math.abs(uppers[1].localAnchorB.x));
    const diffY = Math.abs(uppers[0].localAnchorB.y - uppers[1].localAnchorB.y);
    if (diffX < 0.05 && diffY < 0.05) {
      const avgX = (Math.abs(uppers[0].localAnchorB.x) + Math.abs(uppers[1].localAnchorB.x)) * 0.5;
      const avgY = (uppers[0].localAnchorB.y + uppers[1].localAnchorB.y) * 0.5;
      uppers.forEach((u) => {
        u.localAnchorB.x = (u.localAnchorB.x < 0 ? -1 : 1) * avgX;
        u.localAnchorB.y = avgY;
      });
    }
  }
  const legs = specs.filter((s) => s.role === 'leg' && s.bodyA === 'spreader_beam');
  if (legs.length === 4) {
    const lens = legs.map((l) => l.restLengthM);
    const xs = legs.map((l) => Math.abs(l.localAnchorA.x));
    const ys = legs.map((l) => l.localAnchorA.y);
    if (Math.max(...lens) - Math.min(...lens) < 0.02 && Math.max(...xs) - Math.min(...xs) < 0.05 && Math.max(...ys) - Math.min(...ys) < 0.05) {
      const avgX = xs.reduce((a, b) => a + b, 0) / 4;
      const avgY = ys.reduce((a, b) => a + b, 0) / 4;
      const avgZ = legs.reduce((s, l) => s + Math.abs(l.localAnchorA.z), 0) / 4;
      legs.forEach((l) => {
        const sx = l.localAnchorB.x < 0 ? -1 : 1;
        const sz = avgZ > 0.05 ? (l.localAnchorB.z < 0 ? -1 : 1) : 0;
        l.localAnchorA.x = sx * avgX;
        l.localAnchorA.y = avgY;
        l.localAnchorA.z = sz * avgZ;
      });
    }
  }
}

/**
 * Registers 1:1 Rapier3D RopeJoint links matching phy.cables (exact L0 & symmetric padeye anchors).
 */
export function registerLinksFromSimCables({ bridge, coupler, state, phy, attachWorld, hasBeam, L, W, H }) {
  const mblBaseN = Math.max(150000, (state.wllPerLeg || 16) * 5 * 9810);
  const simCables = Array.isArray(phy?.cables) ? phy.cables : [];

  if (simCables.length && typeof attachWorld === 'function') {
    const seenIds = new Set();
    const specs = [];
    simCables.forEach((c, rawIdx) => {
      if (!c || !c.a || !c.b) return;
      const role = c.role === 'upper' ? 'upper' : (c.role === 'leg' ? 'leg' : (c.role === 'hanger' ? 'hanger' : null));
      if (!role) return;
      const idx = c.index != null ? c.index : rawIdx;
      const id = `${role}_${idx}`;
      if (seenIds.has(id)) return;
      seenIds.add(id);

      const bodyA = mapEndToBodyId(c.a, phy, bridge, hasBeam);
      const bodyB = mapEndToBodyId(c.b, phy, bridge, hasBeam);
      if (!bridge.bodyIds.has(bodyA) || !bridge.bodyIds.has(bodyB) || bodyA === bodyB) return;

      const wA = attachWorld(c.a);
      const wB = attachWorld(c.b);
      if (!wA || !wB) return;
      const localAnchorA = resolveEndLocalAnchor(c.a, bridge, bodyA, wA);
      const localAnchorB = resolveEndLocalAnchor(c.b, bridge, bodyB, wB);
      if (role === 'leg' && bodyA === 'spreader_beam' && bodyB === 'cargo'
        && Math.abs(localAnchorA.x) > 0.15 && Math.abs(localAnchorB.x) > 0.15
        && Math.sign(localAnchorA.x) !== Math.sign(localAnchorB.x)) {
        localAnchorA.x = -localAnchorA.x;
      }
      const span = wA.distanceTo(wB);
      const restLengthM = Math.max(0.08, Number(c.L0) > 0.05 ? Number(c.L0) : Math.max(0.15, span));
      const initialTensionN = Math.max(0, Number(c.tensionT) || 0) * 9810;
      const existingTipU = c.broken && (c.break?.age || 0) > 0.1 && c.break?.tipU ? c.break.tipU.clone() : null;
      const existingTipL = c.broken && (c.break?.age || 0) > 0.1 && c.break?.tipL ? c.break.tipL.clone() : null;
      specs.push({ id, role, bodyA, localAnchorA, bodyB, localAnchorB, restLengthM, initialTensionN, existingTipU, existingTipL, material: state.slingType || 'wire', mblN: role === 'upper' ? mblBaseN * 2 : mblBaseN });
    });
    if (specs.length > 0) {
      normalizeSymmetricSpreaderAnchors(specs);
      specs.forEach((s) => {
        const pA = bridge.localToWorld(s.bodyA, s.localAnchorA);
        const pB = bridge.localToWorld(s.bodyB, s.localAnchorB);
        const liveSpan = Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z);
        const effRest = liveSpan > s.restLengthM * 1.012 ? liveSpan : s.restLengthM;
        const safeMax = Math.max(effRest, liveSpan + 0.002);
        coupler.registerCableLink({ ...s, restLengthM: effRest, jointMaxLength: safeMax });
      });
      return;
    }
  }

  // Fallback when phy.cables has not been built yet: upper_0 = LEFT (-X), upper_1 = RIGHT (+X) matching telemetry.js
  const lugs = Array.isArray(state.lugs) && state.lugs.length ? state.lugs : [
    { x: L * 0.42, y: H * 0.5, z: W * 0.42 }, { x: L * 0.42, y: H * 0.5, z: -W * 0.42 },
    { x: -L * 0.42, y: H * 0.5, z: W * 0.42 }, { x: -L * 0.42, y: H * 0.5, z: -W * 0.42 }
  ];
  const topBody = hasBeam ? 'spreader_beam' : 'hook_block';
  const legLen = Math.max(1.2, state.lowerSlingLength || state.slingLength || 4.0);
  const halfB = Math.max(0.8, L * 0.42);
  const hasWideCrossbar = state.beamType === 'lifting_beam' || state.beamType === 'h_beam' || state.beamType === 'container_spreader';
  const halfBW = Math.max(0.35, W * 0.42);
  const registerSafe = (spec) => {
    const pA = bridge.localToWorld(spec.bodyA, spec.localAnchorA);
    const pB = bridge.localToWorld(spec.bodyB, spec.localAnchorB);
    const liveSpan = Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z);
    coupler.registerCableLink({ ...spec, jointMaxLength: Math.max(spec.restLengthM, liveSpan + 0.002) });
  };
  if (hasBeam) {
    const upLen = Math.max(1.5, state.upperSlingLength || 4.5);
    registerSafe({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -halfB, y: 0.22, z: 0 }, restLengthM: upLen, mblN: mblBaseN * 2 });
    registerSafe({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: halfB, y: 0.22, z: 0 }, restLengthM: upLen, mblN: mblBaseN * 2 });
  }
  lugs.forEach((l, i) => {
    const topZ = hasWideCrossbar ? (l.z >= 0 ? halfBW : -halfBW) : 0;
    const topAnchor = hasBeam ? { x: l.x >= 0 ? halfB : -halfB, y: -0.22, z: topZ } : { x: 0, y: -0.25, z: 0 };
    registerSafe({
      id: `leg_${i}`, bodyA: topBody, localAnchorA: topAnchor,
      bodyB: 'cargo', localAnchorB: { x: l.x, y: l.y, z: l.z },
      restLengthM: legLen, material: state.slingType || 'wire', mblN: mblBaseN
    });
  });
}

/**
 * Mirrors live RopeJoint tensions, slack flags, taut/draped nodes, shackle orientations,
 * and gravity-falling broken cable tips (tipU / tipL) back into phy.cables & Three.js.
 */
export function syncLinksToSimCables({ coupler, rupture, phy, state = null, hwMeshes = [], frameDt = 1 / 60 }) {
  coupler.getAllLinks().forEach((l) => {
    const parts = l.id.split('_');
    const role = parts[0];
    const idx = Number(parts[1] || 0);
    const isLeg = role === 'leg';

    if (isLeg) {
      if (Array.isArray(phy.legTensions)) phy.legTensions[idx] = l.tensionT;
      if (Array.isArray(phy.legSlacks)) phy.legSlacks[idx] = l.slack;
    } else if (role === 'upper' && Array.isArray(phy.upperTensions)) {
      phy.upperTensions[idx] = l.tensionT;
    }

    const simCable = (phy.cables || []).find((c) => c.role === role && c.index === idx);
    if (!simCable) return;
    simCable.tensionT = l.tensionT;
    simCable.slack = l.slack;
    if (!l.broken && Array.isArray(l.worldPts) && l.worldPts.length >= 2) {
      const pA = l.worldPts[0], pB = l.worldPts[l.worldPts.length - 1];
      const chord = pA.distanceTo(pB);
      const isGeomSlack = chord < l.restLengthM * 0.995;
      if (isGeomSlack) {
        simCable.tensionT = 0; simCable.slack = true;
        if (isLeg && Array.isArray(phy.legTensions)) phy.legTensions[idx] = 0;
        else if (role === 'upper' && Array.isArray(phy.upperTensions)) phy.upperTensions[idx] = 0;
      }
      const arc = enforceCablePolylineArcLength(l.worldPts, pA, pB, l.restLengthM, { isTaut: !isGeomSlack, floorY: 0.025, role });
      simCable._liveL0 = l.restLengthM;
      simCable._liveA = pA.clone();
      simCable._liveB = pB.clone();
      simCable._morphArcM = arc;
      simCable.xpbdNodes = l.worldPts;
    } else if (Array.isArray(l.worldPts) && l.worldPts.length >= 2) {
      simCable.xpbdNodes = l.worldPts;
    }

    // Reverse-sync Rapier3D MBL overload rupture back to simCable & state.gear so draw_update splits into falling red stubs (zero 10m ghost lines!)
    if (l.broken) {
      if (!simCable.broken) {
        simCable.broken = true;
        simCable.tensionT = 0;
        simCable.slack = true;
      }
      const gearArr = role === 'upper' ? state?.gear?.uppers : (role === 'hanger' ? state?.gear?.hangers : state?.gear?.legs);
      if (Array.isArray(gearArr) && gearArr[idx] && !gearArr[idx].broken) {
        gearArr[idx].broken = true;
      }
      const whip = rupture?.getWhipPoints?.(l.id);
      if (whip) {
        const uPts = Array.isArray(whip.upperPoints) && whip.upperPoints.length >= 2 ? whip.upperPoints : null;
        const lPts = Array.isArray(whip.lowerPoints) && whip.lowerPoints.length >= 2 ? whip.lowerPoints : null;
        simCable.unifiedWhipUpperPts = uPts;
        simCable.unifiedWhipLowerPts = lPts;
        if (!simCable.break) {
          simCable.break = {
            frac: 0.5, upperLen: l.restLengthM * 0.5, lowerLen: l.restLengthM * 0.5,
            tipU: new THREE.Vector3(), tipL: new THREE.Vector3(), age: 0, settleU: 0, settleL: 0
          };
        }
        if (uPts && simCable.break.tipU) simCable.break.tipU.copy(uPts[uPts.length - 1]);
        if (lPts && simCable.break.tipL) simCable.break.tipL.copy(lPts[lPts.length - 1]);
        simCable.break.age = (simCable.break.age || 0) + frameDt;
        const settle = Math.min(1, simCable.break.age / 0.65);
        simCable.break.settleU = settle;
        simCable.break.settleL = settle;
      }
    } else {
      simCable.unifiedWhipUpperPts = null;
      simCable.unifiedWhipLowerPts = null;
    }
  });
}
