// @purpose: Tính áp suất ép mép cáp p_edge = |F_bearing|/(d·L), xét tấm lót góc & σy để móp mép cục bộ lưới OOG/Container và neo khít P_kink (0.0mm xuyên)
import * as THREE from 'three';
import { YIELD_STRENGTH_MPA } from './DynamicMeshDentingEngine.js';
import { applyDirectionalPlasticImpact } from '../graphics/DirectionalImpactDentHelper.js';
import {
  collectActiveSolidObstaclesSI,
  solveConvexEdgeCableDeflection,
  resamplePolylinePreservingKinksSI
} from '../core/ConvexEdgeCableDeflectionSolver.js';

const _invMat = new THREE.Matrix4();
const _wPt = new THREE.Vector3();
const _wDir = new THREE.Vector3();
const _locPt = new THREE.Vector3();
const _locDir = new THREE.Vector3();
const _box = new THREE.Box3();
const _dentGrooves = new Map();
const _stictionMapByCable = new Map();

export function getActiveDentGroovesMap() { return _dentGrooves; }
export function getCableStictionMap(cableKey) {
  let m = _stictionMapByCable.get(cableKey);
  if (!m) { m = new Map(); _stictionMapByCable.set(cableKey, m); }
  return m;
}
export function resetBearingCrushAndStiction() {
  _dentGrooves.clear();
  _stictionMapByCable.clear();
}

/** Ensures a primitive BoxGeometry mesh has enough edge vertices for local plastic indentation. */
function ensureSubdividedBoxForEdgeCrush(mesh) {
  const geo = mesh?.geometry;
  const pos = geo?.attributes?.position;
  if (!pos || pos.count > 36 || geo.userData?._subdividedForCrush) return;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return;
  const sx = Math.max(0.05, bb.max.x - bb.min.x);
  const sy = Math.max(0.05, bb.max.y - bb.min.y);
  const sz = Math.max(0.05, bb.max.z - bb.min.z);
  const nextGeo = new THREE.BoxGeometry(sx, sy, sz, 16, 6, 8);
  const cx = (bb.min.x + bb.max.x) * 0.5, cy = (bb.min.y + bb.max.y) * 0.5, cz = (bb.min.z + bb.max.z) * 0.5;
  if (Math.abs(cx) > 1e-4 || Math.abs(cy) > 1e-4 || Math.abs(cz) > 1e-4) nextGeo.translate(cx, cy, cz);
  nextGeo.userData._subdividedForCrush = true;
  mesh.geometry = nextGeo;
  geo.dispose?.();
}

/** Computes local edge bearing force F = T(u_up + u_down) and stress p_edge (MPa) with CornerProtector check. */
export function computeCableEdgeBearingStress({
  kink,
  tensionN = 0,
  cableDiaMm = 24,
  hasCornerProtector = false
} = {}) {
  if (!kink || tensionN <= 10 || !kink.uUp || !kink.uDown) {
    return { bearingForceN: 0, pressureMPa: 0, yieldMPa: Number(kink?.yieldStrengthMPa) || 180, exceedsYield: false, crushDepthM: 0 };
  }
  const fx = kink.uUp.x + kink.uDown.x, fy = kink.uUp.y + kink.uDown.y, fz = kink.uUp.z + kink.uDown.z;
  const vecMag = Math.hypot(fx, fy, fz);
  const bearingForceN = Math.max(0, Number(tensionN) || 0) * vecMag;
  const dM = Math.max(0.008, (Number(cableDiaMm) || 24) / 1000);
  const wEff = hasCornerProtector ? Math.max(0.11, dM * 4.5) : dM;
  const lBear = hasCornerProtector ? 0.14 : Math.max(0.012, dM * 0.85);
  const pressureMPa = bearingForceN / (wEff * lBear * 1e6);
  const yieldMPa = Number(kink.yieldStrengthMPa) || YIELD_STRENGTH_MPA[kink.materialClass] || 180;
  const ratio = pressureMPa / Math.max(1, yieldMPa);
  const exceedsYield = ratio > 1.0 && vecMag > 0.035;
  const crushDepthM = exceedsYield ? Math.min(0.052, Math.max(0.008, 0.010 + Math.sqrt(ratio - 1.0) * 0.018)) : 0;
  return { bearingForceN, pressureMPa: +pressureMPa.toFixed(2), yieldMPa, exceedsYield, crushDepthM: +crushDepthM.toFixed(4) };
}

function indentEdgeVerticesInRoot(targetRoot, worldPt, inwardNormal, depthDeltaM, radiusM = 0.24) {
  if (!targetRoot || depthDeltaM <= 0.001) return 0;
  targetRoot.updateMatrixWorld?.(true);
  _wPt.set(worldPt.x, worldPt.y, worldPt.z);
  _wDir.set(inwardNormal.x, inwardNormal.y, inwardNormal.z).normalize();
  let movedTotal = 0;
  targetRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position || obj.userData?.noDent) return;
    if (/strap|lashing|decal|tag|marker/i.test(obj.name || '')) return;
    _box.setFromObject(obj);
    if (_box.distanceToPoint(_wPt) > radiusM * 1.4) return;
    ensureSubdividedBoxForEdgeCrush(obj);
    const pos = obj.geometry.attributes.position;
    if (!obj.geometry.userData._origPositions) obj.geometry.userData._origPositions = new Float32Array(pos.array);
    _invMat.copy(obj.matrixWorld).invert();
    _locPt.copy(_wPt).applyMatrix4(_invMat);
    _locDir.copy(_wDir).transformDirection(_invMat).normalize();
    let moved = 0;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const d = Math.hypot(vx - _locPt.x, vy - _locPt.y, vz - _locPt.z);
      if (d > radiusM) continue;
      const w = Math.pow(1 - d / radiusM, 2);
      const step = depthDeltaM * w;
      pos.setXYZ(i, vx + _locDir.x * step, vy + _locDir.y * step, vz + _locDir.z * step);
      moved++;
    }
    if (moved > 0) {
      pos.needsUpdate = true;
      obj.geometry.computeVertexNormals();
      movedTotal += moved;
    }
  });
  return movedTotal;
}

/** Evaluates bearing crush on all kinks for a sling and applies localized mesh denting if p_edge > sigma_y. */
export function syncCableBearingCrush({
  kinks = [],
  tensionN = 0,
  cableDiaMm = 24,
  state = null,
  activeCargoVisual = null
} = {}) {
  const hasProtector = Boolean(state?.hasCornerProtector || state?.cornerProtector || state?.gear?.cornerProtector);
  let crushedCount = 0;
  let maxPressureMPa = 0;
  for (const k of kinks) {
    const res = computeCableEdgeBearingStress({ kink: k, tensionN, cableDiaMm, hasCornerProtector: hasProtector });
    if (res.pressureMPa > maxPressureMPa) maxPressureMPa = res.pressureMPa;
    k.bearingForceN = res.bearingForceN;
    k.pressureMPa = res.pressureMPa;
    if (!res.exceedsYield) continue;
    const key = `${k.obstacleId}:${k.edgeId}`;
    const prevDepth = _dentGrooves.get(key) || 0;
    if (res.crushDepthM <= prevDepth + 0.0025) continue;
    const delta = res.crushDepthM - prevDepth;
    _dentGrooves.set(key, res.crushDepthM);
    const oogGrp = k.obstacleId === 'cargo_oog' ? activeCargoVisual?.getObjectByName?.('flatRackOogCargo') : null;
    const moved = indentEdgeVerticesInRoot(oogGrp || activeCargoVisual, k.worldPoint, k.inwardNormal, delta, 0.26);
    if (moved > 0) {
      crushedCount++;
      if (state) state._bearingCrushRev = (state._bearingCrushRev || 0) + 1;
    }
  }
  return { crushedCount, maxPressureMPa, hasProtector };
}

/** Evaluates high-energy swinging beam, hook, or broken-whip strike against cargo/OOG yield strength. */
export function evaluateGearAndWhipCargoImpactCrush({
  scene = null,
  activeCargoVisual = null,
  cargoRootGroup = null,
  contactWorldPt,
  inwardNormal = { x: 0, y: -1, z: 0 },
  impactMassKg = 450,
  closingSpeedMps = 0,
  contactAreaM2 = 0.02,
  materialClass = 'wood_crate'
} = {}) {
  const v = Math.abs(Number(closingSpeedMps) || 0);
  if (v < 0.45 || !contactWorldPt) return { triggered: false, impactMPa: 0 };
  const sigmaY = YIELD_STRENGTH_MPA[materialClass] || 45;
  const fDynN = (Math.max(10, impactMassKg) * v) / 0.04;
  const impactMPa = fDynN / (Math.max(0.004, contactAreaM2) * 1e6);
  if (impactMPa <= sigmaY) return { triggered: false, impactMPa: +impactMPa.toFixed(2) };
  const target = activeCargoVisual || cargoRootGroup;
  const res = applyDirectionalPlasticImpact({
    scene, targetRoot: target, contactWorldPt, impulseNormal: inwardNormal,
    massAKg: Math.max(50, impactMassKg), normalSpeedMps: v, materialA: materialClass, materialB: 'forged_steel'
  });
  return { triggered: Boolean(res?.triggered), impactMPa: +impactMPa.toFixed(2), movedVertices: res?.movedVertices || 0 };
}

export { collectActiveSolidObstaclesSI };

/** Returns per-rAF-frame cached SI solid obstacles when inside the render loop, or fresh obstacles otherwise. */
export function getFrameCachedSolidObstaclesSI({ state = {}, phy = {} } = {}) {
  if (phy && phy._inRafStep && Number.isInteger(phy._rafFrameTick)) {
    if (phy._cachedSolidObsTick === phy._rafFrameTick && Array.isArray(phy._cachedSolidObsSI)) {
      return phy._cachedSolidObsSI;
    }
    const fresh = collectActiveSolidObstaclesSI({ state, phy });
    phy._cachedSolidObsSI = fresh;
    phy._cachedSolidObsTick = phy._rafFrameTick;
    return fresh;
  }
  return collectActiveSolidObstaclesSI({ state, phy });
}

/** High-level helper for draw_update & TwoWayCableCoupler: runs SI edge-kink deflection + bearing crush + kink-preserving resample. */
export function solveAndApplySlingEdgeDeflection({
  pointA, pointB, state, phy, cable = null, meta = {},
  simPad = 0.014, diaMm = 24, tensionN = 0, segments = 16,
  allowA = null, allowB = null, activeCargoVisual = null, obstacles = null
} = {}) {
  const roleNow = meta.role || cable?.role || 'leg';
  if (!pointA || !pointB || !state || roleNow === 'upper') return null;
  const obsList = obstacles || getFrameCachedSolidObstaclesSI({ state, phy });
  if (!obsList.length) return null;
  const ownBeamId = (cable?.a?.kind === 'body' && cable.a.body?.id != null) ? `beam:${cable.a.body.id}`
    : ((cable?.b?.kind === 'body' && cable.b.body?.id != null) ? `beam:${cable.b.body.id}` : null);
  const skipObstacleIds = new Set([...(allowA || []), ...(allowB || []), ...(ownBeamId ? [ownBeamId] : [])].filter((id) => id !== 'cargo'));
  const cableKey = `${roleNow}_${meta.index ?? cable?.index ?? 0}`;
  const res = solveConvexEdgeCableDeflection({
    anchorA: pointA, anchorB: pointB, obstacles: obsList, cableRadiusM: simPad, clearanceM: 0.002,
    dentGrooves: _dentGrooves, prevStictionState: getCableStictionMap(cableKey), skipObstacleIds
  });
  if (!res.deflected) {
    if (cable) { cable._kinks = null; cable._kinked = false; }
    return null;
  }
  _stictionMapByCable.set(cableKey, res.stictionState);
  if (cable) { cable._kinks = res.kinks; cable._kinked = true; }
  syncCableBearingCrush({ kinks: res.kinks, tensionN, cableDiaMm: diaMm, state, activeCargoVisual });
  return resamplePolylinePreservingKinksSI(res.points, res.kinkIndices, Math.max(8, segments))
    .map((p) => new THREE.Vector3(p.x, p.y, p.z));
}
