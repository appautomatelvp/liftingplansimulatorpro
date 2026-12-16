// @purpose: Trích xuất cấu hình Flat Rack + OOG và đa dầm ngáng (kể cả Basket Spreader 2 thanh) từ Three.js, đồng bộ ngược chính xác world -> local cho flatRackOogCargo và mọi phy.beams[k] từ Rapier3D
import * as THREE from 'three';
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';
import { buildOogBaseSkidCollider, enforceIntactOogDeckConstraint } from '../core/PlatformOogSkidColliderHelper.js';
import { getIsoContainerContract } from './PhysicsContractLoader.js';

const _qCargoInv = new THREE.Quaternion();
const _qOog = new THREE.Quaternion();
const _qRel = new THREE.Quaternion();
const _vCenterW = new THREE.Vector3();
const _vRel = new THREE.Vector3();

/**
 * Extracts exact non-penetrating Flat Rack deckTopY & OOG crate parameters from Three.js visual metadata.
 */
export function extractOogAndFlatRackConfig({ state, phy, activeCargoVisual, L, W, H }) {
  const isoSpec = resolveIsoSpecFromState(state);
  const isCollapsed = isoSpec?.variantType === 'wall' && state.isoVariant === 'collapsed';
  const isFlatRackFamily = state.cargoType === 'flatrack' || state.cargoType === 'flatrack20'
    || state.cargoType === 'flatrack40hc' || state.cargoType === 'flatrack45hc'
    || state.cargoType === 'flatrack20fixed' || state.cargoType === 'flatrack40fixed'
    || isoSpec?.category === 'flatrack';
  const isPlatformFamily = state.cargoType === 'platform' || state.cargoType === 'platform20' || isoSpec?.category === 'platform';
  const isFlatRack = isFlatRackFamily && !isCollapsed;
  const hasDeckOogHost = isFlatRackFamily || isPlatformFamily;
  const oogGroup = hasDeckOogHost && state.oogHasCargo !== false ? activeCargoVisual?.getObjectByName?.('flatRackOogCargo') : null;
  const oogMeta = oogGroup?.userData?.oogMeta || null;
  const defaultTareT = isoSpec?.tareT || 5.0;
  const tareKg = hasDeckOogHost ? Math.max(2500, (state.tareT || defaultTareT) * 1000) : Math.max(200, (state.weight || 20) * 1000);
  const oogMassKg = oogMeta ? Math.max(800, ((state.weight || 24) - (state.tareT || defaultTareT)) * 1000) : 0;

  const bakedIso = getIsoContainerContract(isoSpec?.isoCode || state?.isoCode);
  const bakedDeckThick = bakedIso && Number.isFinite(bakedIso.measuredDeckTopLocalY) ? +(H * 0.5 + bakedIso.measuredDeckTopLocalY).toFixed(4) : null;
  const measuredDeck = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (bakedDeckThick || isoSpec?.deckTopY || 0.612);
  const deckThickness = Math.max(L < 8 ? 0.365 : 0.654, Number(oogMeta?.deckH) || measuredDeck);
  const wallPart = bakedIso?.colliderParts?.find((p) => p.role === 'end_wall_neg_x' || p.role === 'end_wall_pos_x');
  const wallThickness = wallPart ? +(wallPart.halfExtents[0] * 2).toFixed(4) : (isoSpec?.endWallThick || 0.275);
  const deckTopLocalY = Math.max(
    Number.isFinite(oogMeta?.deckTopY) ? oogMeta.deckTopY : -Infinity,
    Number.isFinite(bakedIso?.measuredDeckTopLocalY) ? bakedIso.measuredDeckTopLocalY : -Infinity,
    -H * 0.5 + deckThickness
  );

  let oogPayload = null;
  let oogVisualCenter = null;
  if (hasDeckOogHost && oogMeta && oogMassKg > 0) {
    const rawCL = Math.max(0.6, Number(oogMeta.cL) || L * 0.72);
    const maxClearL = isFlatRack ? Math.max(0.8, L - wallThickness * 2 - 0.04) : rawCL;
    const cL = Math.min(rawCL, maxClearL);
    const cW = Math.max(0.5, Number(oogMeta.cW) || W * 0.85);
    const cH = Math.max(0.4, Number(oogMeta.cH) || 1.8);
    const centerY = Number.isFinite(oogMeta.centerY)
      ? oogMeta.centerY
      : ((Number.isFinite(oogMeta.cargoBottomY) ? oogMeta.cargoBottomY : deckTopLocalY) + cH * 0.5);
    oogVisualCenter = { x: Number(oogMeta.offsetX) || 0, y: centerY, z: Number(oogMeta.offsetZ) || 0 };
    const oogSt = phy?.oogState;
    const lashSecured = !(oogSt && (oogSt.strapsBroken || oogSt.status === 'sliding' || oogSt.status === 'falling' || oogSt.status === 'grounded'));
    oogPayload = {
      massKg: oogMassKg, L: cL, W: cW, H: cH,
      localCenter: { x: oogVisualCenter.x, y: Math.max(centerY, deckTopLocalY + cH * 0.5 + 0.005), z: oogVisualCenter.z },
      lashSecured,
      lashingBreakForceN: state.oogLashingMblN || oogMassKg * 9.81 * 0.22
    };
  }

  return { isFlatRack, tareKg, deckThickness, wallThickness, deckTopLocalY, oogPayload, oogVisualCenter };
}

/** Mounts OOG base-skid collider + lashing fixed joint with 0mm initial overlap & solid deck contact guard. */
export function mountSafeOogLashingJoint(bridge, oogPayload, { deckTopLocalY } = {}) {
  if (!bridge?.ready || !oogPayload || !bridge.bodyIds?.has('cargo') || !bridge.bodyIds?.has('oog_payload')) return null;
  const oogMeta = bridge.bodyMeta?.get?.('oog_payload');
  if (Number.isFinite(deckTopLocalY) && oogMeta && !oogMeta._v91SkidAdded) {
    const skidCol = buildOogBaseSkidCollider({ oogPayload, deckTopLocalY });
    if (skidCol) {
      bridge.backend.addCollider?.('oog_payload', skidCol);
      oogMeta.colliders = oogMeta.colliders || [];
      oogMeta.colliders.push(skidCol);
      bridge.refreshMassProperties?.();
    }
    oogMeta._v91SkidAdded = true;
  }
  if (!oogPayload.lashSecured) return null;
  const manifolds = bridge.backend.getContactManifolds?.('cargo', 'oog_payload') || [];
  let maxDepth = 0;
  for (const m of manifolds) if ((m.depthM || 0) > maxDepth) maxDepth = m.depthM;
  if (maxDepth > 0.0005) {
    const o0 = bridge.getTransform('oog_payload');
    bridge.backend.setBodyTranslation?.('oog_payload', { x: o0.position.x, y: o0.position.y + maxDepth + 0.002, z: o0.position.z });
    bridge.refreshMassProperties?.();
  }
  const cTf = bridge.getTransform('cargo'), oTf = bridge.getTransform('oog_payload');
  if (!cTf || !oTf) return null;
  const qInv = new THREE.Quaternion(cTf.quaternion.x, cTf.quaternion.y, cTf.quaternion.z, cTf.quaternion.w).invert();
  const rel = new THREE.Vector3(oTf.position.x - cTf.position.x, oTf.position.y - cTf.position.y, oTf.position.z - cTf.position.z).applyQuaternion(qInv);
  const jointId = bridge.createJoint({
    id: 'joint_oog_lashing', type: 'fixed', bodyA: 'cargo', bodyB: 'oog_payload',
    anchorA: { x: +rel.x.toFixed(4), y: +rel.y.toFixed(4), z: +rel.z.toFixed(4) },
    anchorB: { x: 0, y: 0, z: 0 }, contactsEnabled: true, breakForceN: oogPayload.lashingBreakForceN || 50000
  });
  bridge.backend?.joints?.get?.('joint_oog_lashing')?.handle?.setContactsEnabled?.(true);
  if (Array.isArray(bridge.substepCallbacks) && !bridge._v91OogSubstepGuard) {
    bridge._v91OogSubstepGuard = true;
    bridge.substepCallbacks.push((_h, _subIdx, b) => enforceIntactOogDeckConstraint(b));
  }
  return jointId;
}

/**
 * Extracts 1 or N beam rigid-body specs (supports single Spreader/H-Beam/Lifting Beam AND 2-bar Basket Spreader).
 */
export function extractBeamSpecsFromSim({ state, phy, L, W }) {
  const hasBeam = Boolean(state.beamType && state.beamType !== 'none');
  if (!hasBeam) return [];
  const simBeams = Array.isArray(phy?.beams) && phy.beams.length ? phy.beams : [null];
  const count = simBeams.length;
  const totalBeamKg = Math.max(400, (state.beamMassT || 1.4) * 1000);
  const perBeamKg = Math.max(200, totalBeamKg / count);

  return simBeams.map((b, idx) => {
    const id = count === 1 ? 'spreader_beam' : `spreader_beam_${idx}`;
    const isBasket = state.beamType === 'basket';
    const axis = b?.axis === 'z' || (isBasket && count >= 2) ? 'z' : 'x';
    const bLen = Number(b?.length) > 0.6
      ? Number(b.length)
      : (b?.half?.x && axis === 'x' ? b.half.x * 2 : (axis === 'z' ? Math.max(1.5, W * 1.1) : Math.max(1.5, L * 0.9)));
    const isWideFrame = state.beamType === 'lifting_beam' || state.beamType === 'h_beam' || state.beamType === 'container_spreader' || state.beamType === 'sts_spreader';
    const minCross = isBasket ? 0.24 : 0.40;
    const bWidth = isWideFrame
      ? Math.max(0.48, (b?.half?.z ? b.half.z * 2 : W * 0.96))
      : Math.max(minCross, (b?.radius ? b.radius * 2 : minCross));
    const bHeight = Math.max(minCross, b?.half?.y ? b.half.y * 2 : (b?.radius ? b.radius * 2 : (isBasket ? 0.24 : 0.44)));
    return {
      id,
      type: state.beamType,
      axis,
      L: bLen,
      W: bWidth,
      H: bHeight,
      massKg: Number(b?.mass) > 80 ? Number(b.mass) : perBeamKg,
      pos: b?.x ? { x: b.x.x, y: b.x.y, z: b.x.z } : undefined,
      rotation: b?.q ? { x: b.q.x, y: b.q.y, z: b.q.z, w: b.q.w } : undefined
    };
  });
}

/**
 * Exact 6-DOF world -> cargo-local inverse transform for flatRackOogCargo (zero flip or X-crossing at any tilt).
 */
export function syncOogVisualFromBridge({ bridge, cTf, cargoQuat, oogVisualCenter, activeCargoVisual }) {
  if (!bridge.bodyIds.has('oog_payload') || !oogVisualCenter || !activeCargoVisual) return;
  if (enforceIntactOogDeckConstraint(bridge)) {
    const liveC = bridge.getTransform('cargo');
    cTf = liveC;
    cargoQuat.set(liveC.quaternion.x, liveC.quaternion.y, liveC.quaternion.z, liveC.quaternion.w);
    if (activeCargoVisual.parent?.isObject3D) {
      activeCargoVisual.parent.position.set(liveC.position.x, liveC.position.y, liveC.position.z);
      activeCargoVisual.parent.quaternion.copy(cargoQuat);
    }
  }
  const oogGroup = activeCargoVisual.getObjectByName('flatRackOogCargo');
  if (!oogGroup) return;
  if (bridge.jointMeta?.get('joint_oog_lashing')?.broken) {
    const lg = activeCargoVisual.getObjectByName('flatRackLashingStraps');
    if (lg?.visible) lg.visible = false;
  }
  const oTf = bridge.getTransform('oog_payload');
  _qCargoInv.copy(cargoQuat).invert();
  _qOog.set(oTf.quaternion.x, oTf.quaternion.y, oTf.quaternion.z, oTf.quaternion.w);
  _vCenterW.set(oogVisualCenter.x, oogVisualCenter.y, oogVisualCenter.z).applyQuaternion(_qOog);
  _vRel.set(
    oTf.position.x - _vCenterW.x - cTf.position.x,
    oTf.position.y - _vCenterW.y - cTf.position.y,
    oTf.position.z - _vCenterW.z - cTf.position.z
  ).applyQuaternion(_qCargoInv);
  _qRel.copy(_qCargoInv).multiply(_qOog);
  oogGroup.position.copy(_vRel);
  oogGroup.quaternion.copy(_qRel);
}

/**
 * Evaluates IMO CSS Code Annex 13 Coulomb sliding friction & floor-impact shock on Flat Rack OOG lashing straps.
 * Releases `joint_oog_lashing` dynamically when tilt shear or impact deceleration exceeds strap capacity.
 */
export function evaluateOogLashingCoulombBreak({ bridge, phy, state, cargoTiltDeg = 0, floorImpactMps = 0 } = {}) {
  if (!bridge?.ready || !bridge.bodyIds?.has('oog_payload')) return false;
  const meta = bridge.jointMeta?.get('joint_oog_lashing');
  if (!meta || meta.broken) return false;

  const oogMeta = bridge.bodyMeta?.get('oog_payload');
  const massKg = Math.max(500, oogMeta?.massKg || 10000);
  const theta = THREE.MathUtils.degToRad(Math.max(0, Math.min(89, Number(cargoTiltDeg) || 0)));
  const mu = 0.25; // dry timber-on-steel friction per IMO CSS Code Annex 13
  const gravityShearN = Math.max(0, massKg * 9.81 * (Math.sin(theta) - mu * Math.cos(theta)));
  const impactShearN = floorImpactMps > 0.7 ? massKg * (floorImpactMps / 0.08) * 0.45 : 0;
  const totalStrapLoadN = gravityShearN + impactShearN;
  const breakN = Math.max(1000, Number(meta.breakForceN) || massKg * 9.81 * 0.22);

  if (totalStrapLoadN < breakN) return false;

  bridge.breakJoint('joint_oog_lashing');
  bridge.backend?.wakeUp?.('oog_payload');
  if (phy) {
    if (!phy.oogState) phy.oogState = {};
    phy.oogState.strapsBroken = true;
    phy.oogState.status = 'sliding';
  }
  return true;
}

/**
 * Syncs all 1 or N beam rigid bodies (including both Basket Spreader bars) back to Three.js & phy.beams[k].
 */
export function syncBeamsVisualFromBridge({ bridge, phy, spreaderRootGroup }) {
  const beamIds = Array.isArray(bridge.beamBodyIds) && bridge.beamBodyIds.length
    ? bridge.beamBodyIds
    : (bridge.bodyIds.has('spreader_beam') ? ['spreader_beam'] : []);
  if (!beamIds.length) return;
  const simBeams = Array.isArray(phy?.beams) ? phy.beams : [];
  beamIds.forEach((id, idx) => {
    if (!bridge.bodyIds.has(id)) return;
    const bTf = bridge.getTransform(id);
    const b = simBeams[idx];
    if (b) {
      b.x?.set?.(bTf.position.x, bTf.position.y, bTf.position.z);
      b.q?.set?.(bTf.quaternion.x, bTf.quaternion.y, bTf.quaternion.z, bTf.quaternion.w);
      b.group?.position?.set(bTf.position.x, bTf.position.y, bTf.position.z);
      b.group?.quaternion?.set(bTf.quaternion.x, bTf.quaternion.y, bTf.quaternion.z, bTf.quaternion.w);
    } else if (idx === 0 && spreaderRootGroup) {
      spreaderRootGroup.position.set(bTf.position.x, bTf.position.y, bTf.position.z);
      spreaderRootGroup.quaternion.set(bTf.quaternion.x, bTf.quaternion.y, bTf.quaternion.z, bTf.quaternion.w);
    }
  });
}
