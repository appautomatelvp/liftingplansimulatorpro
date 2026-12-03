// @purpose: Tính khoảng sáng gầm theo 8 góc xoay thật, tải móc thực khi hàng chạm sàn/đứt cáp và khóa cứng trạng thái NGUY HIỂM khi có bất kỳ sợi cáp nào đứt
import * as THREE from 'three';

const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _up = new THREE.Vector3();

/**
 * Computes true bottom clearance (m) across all 8 rotated corners of the cargo OBB above `floorY`.
 * Prevents false high clearance readings (e.g. 1.11 m) when one end of a tilted container touches the floor.
 */
export function computeRotatedBoxClearance({ pos, quat, L = 6, W = 2.4, H = 2.4, floorY = 0 } = {}) {
  if (!pos) return 0;
  const hx = Math.max(0.1, Number(L) || 6) * 0.5;
  const hy = Math.max(0.1, Number(H) || 2.4) * 0.5;
  const hz = Math.max(0.1, Number(W) || 2.4) * 0.5;
  _q.set(quat?.x || 0, quat?.y || 0, quat?.z || 0, quat?.w !== undefined ? quat.w : 1).normalize();

  let minY = Infinity;
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        _v.set(sx * hx, sy * hy, sz * hz).applyQuaternion(_q);
        const wy = (Number(pos.y) || 0) + _v.y;
        if (wy < minY) minY = wy;
      }
    }
  }
  return Math.max(0, minY - (Number(floorY) || 0));
}

/**
 * Computes true tilt angle (degrees) of a body from vertical +Y using its live quaternion.
 */
export function computeTiltDegFromQuat(quat) {
  if (!quat) return 0;
  _q.set(quat.x || 0, quat.y || 0, quat.z || 0, quat.w !== undefined ? quat.w : 1).normalize();
  _up.set(0, 1, 0).applyQuaternion(_q);
  return THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(_up.y, -1, 1)));
}

/**
 * Computes realistic live hook load (metric tonnes):
 * - When fully airborne & intact: equals grossHookLoadT (cargo + below-hook rigging).
 * - When grounded, partially resting on floor, or post-rupture: sums actual vertical reaction
 *   from intact loaded cables plus below-hook rigging, clamped to [belowHookRiggingT, grossHookLoadT].
 */
export function computeLiveHookLoadT({ phy, state, mb, vertAngDeg = 0, allSlack = false, anyBroken = false } = {}) {
  const belowHook = Math.max(0, Number(mb?.belowHookRiggingT) || 0);
  const grossHook = Math.max(belowHook, Number(mb?.grossHookLoadT) || belowHook);
  const hasBeam = Boolean(state?.beamType && state.beamType !== 'none');

  // Honest zero-load check: if ALL cables directly attached to the hook are severed, hook carries 0.00 t (no phantom 1.48 t!)
  const gearUppers = Array.isArray(state?.gear?.uppers) ? state.gear.uppers : [];
  const gearLegs = Array.isArray(state?.gear?.legs) ? state.gear.legs : [];
  const cables = Array.isArray(phy?.cables) ? phy.cables : [];
  const upperCables = cables.filter((c) => c && c.role === 'upper');
  const legCables = cables.filter((c) => c && c.role === 'leg');
  const allUppersBroken = hasBeam && (
    (upperCables.length > 0 && upperCables.every((c) => c.broken))
    || (gearUppers.length > 0 && gearUppers.every((u) => u?.broken))
  );
  const allLegsBrokenNoBeam = !hasBeam && (
    (legCables.length > 0 && legCables.every((c) => c.broken))
    || (gearLegs.length > 0 && gearLegs.every((l) => l?.broken))
  );
  if (allUppersBroken || allLegsBrokenNoBeam || phy?.beamFreeFall) return 0;

  if (allSlack) return belowHook;

  const clr = Number(phy?.groundClearance) || 0;
  const onFloor = Boolean(phy?._unifiedCargoOnFloor) || clr <= 0.03;

  // STS Direct Twistlock grounded on floor: hook supports only spreader mass when resting/lowering onto ground
  const isStsDirect = state?.beamType === 'container_spreader' && state?.stsAttachMode !== 'cable';
  if (isStsDirect && onFloor && !phy?._trialLiftActive && (Number(phy?.hoistSpeed) || 0) <= 0.01) {
    return belowHook;
  }

  if (!onFloor && !anyBroken) return grossHook;

  // Sum true vertical force carried by intact cargo-supporting lower legs
  let verticalCargoT = 0;
  let usedCables = false;
  for (let i = 0; i < cables.length; i++) {
    const c = cables[i];
    if (!c || c.role !== 'leg' || c.broken || c.slack) continue;
    const t = Math.max(0, Number(c.tensionT) || 0);
    if (t <= 0.01) continue;
    usedCables = true;
    const angRad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(Number(c.angleDeg) || 60, 15, 90));
    verticalCargoT += t * Math.sin(angRad);
  }

  if (!usedCables) {
    const legT = Array.isArray(phy?.legTensions) ? phy.legTensions : [];
    const cosV = Math.max(0.25, Math.cos(THREE.MathUtils.degToRad(THREE.MathUtils.clamp(vertAngDeg, 0, 75))));
    for (let i = 0; i < legT.length; i++) {
      if (state?.gear?.legs?.[i]?.broken) continue;
      verticalCargoT += Math.max(0, Number(legT[i]) || 0) * cosV;
    }
  }

  if (!onFloor && anyBroken) {
    return grossHook;
  }

  return THREE.MathUtils.clamp(verticalCargoT + belowHook, belowHook, grossHook);
}

/**
 * Computes HUD risk score [0..100] with hard safety invariants:
 * ANY parted/broken cable OR crane chart overload (> 100%) forces risk = 100 (DANGER / NGUY HIỂM).
 */
export function evaluateSafetyRiskScore({
  anyBroken = false,
  craneOverloadPct = 0,
  maxT = 0,
  wllPerLeg = 15,
  vertAng = 0,
  tiltDeg = 0,
  groundClearance = 0,
  groundId = 'flat'
} = {}) {
  if (anyBroken || Number(craneOverloadPct) > 100) return 100;
  let risk = Math.min(40, (maxT / Math.max(0.1, wllPerLeg)) * 40);
  risk += Math.min(30, Math.max(0, vertAng - 25) * 0.8);
  if (groundClearance > 0.05) risk += Math.min(25, tiltDeg * 1.4);
  if (groundId === 'rough') risk += 8;
  return Math.max(0, Math.min(100, risk));
}
