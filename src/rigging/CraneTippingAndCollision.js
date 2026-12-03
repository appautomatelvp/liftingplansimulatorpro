// @purpose: Vật lý cẩu 3D thực tế: tính góc nhấc chân chống/lật cẩu khi quá tải biểu đồ (>100%), chặn va chạm thân cẩu/cabin với kiện hàng (cấm cắt xuyên buồng lái) và quán tính đong đưa khi quay cần Slew
import * as THREE from 'three';

const _pivot = new THREE.Vector3();
const _dir = new THREE.Vector3();

/**
 * Computes physical overturning tipping angle (degrees) when crane utilization exceeds 100% of chart capacity.
 * Below 100%: 0 deg (stable on outriggers/tracks). Above 100%: rear outriggers/tracks lift visibly off the floor.
 */
export function computeCraneTippingAngleDeg({ utilPct = 0, isAirborne = false, groundClearance = 0 } = {}) {
  const u = Number(utilPct) || 0;
  const loaded = Boolean(isAirborne) || (Number(groundClearance) || 0) > 0.02;
  if (!loaded || u <= 100) return 0;
  return Math.min(22, +((u - 100) * 0.14).toFixed(2));
}

/**
 * Smoothly pitches the 3D crane superstructure & carrier toward the overloaded hook direction,
 * visibly lifting rear outriggers / crawler tracks off the ground during chart overload (> 100%).
 */
export function applyCraneTippingVisual({ craneVehicleGroup, craneDynamicParts, phy, state, dt = 1 / 60 } = {}) {
  if (!craneVehicleGroup || !craneDynamicParts || !phy) return 0;
  const isSlewingCrane = craneDynamicParts.type === 'slewing_telescopic' || craneDynamicParts.type === 'slewing';
  if (!isSlewingCrane) {
    craneVehicleGroup.rotation.x = 0;
    craneVehicleGroup.rotation.z = 0;
    craneVehicleGroup.position.y = 0;
    return 0;
  }

  const targetDeg = computeCraneTippingAngleDeg({
    utilPct: phy.craneUtilPct || 0,
    isAirborne: (phy.groundClearance || 0) > 0.02,
    groundClearance: phy.groundClearance || 0
  });
  const curDeg = Number(phy._craneTipDeg) || 0;
  const alpha = Math.min(1, Math.max(0.04, (Number(dt) || 1 / 60) * 4.2));
  const nextDeg = curDeg + (targetDeg - curDeg) * alpha;
  phy._craneTipDeg = nextDeg;

  const rad = THREE.MathUtils.degToRad(nextDeg);
  const origin = craneDynamicParts.slewOrigin || craneDynamicParts.basePos;
  const hp = phy.hookPos;
  if (origin && hp && rad > 1e-4) {
    _dir.set(hp.x - origin.x, 0, hp.z - origin.z);
    if (_dir.lengthSq() > 1e-4) _dir.normalize();
    else _dir.set(0, 0, 1);
    // Tilt carrier toward load direction: pitch around horizontal axis perpendicular to _dir
    craneVehicleGroup.rotation.x = _dir.z * rad;
    craneVehicleGroup.rotation.z = -_dir.x * rad;
    // Lift carrier base slightly so front tracks/outriggers pivot on y=0 while rear lifts visibly
    craneVehicleGroup.position.y = Math.sin(rad) * 2.4;
  } else {
    craneVehicleGroup.rotation.x = 0;
    craneVehicleGroup.rotation.z = 0;
    craneVehicleGroup.position.y = 0;
  }
  return nextDeg;
}

/**
 * Returns the world-space solid collision bounding box of the active 3D crane's cab, counterweight,
 * undercarriage, and boom base so hanging cargo can NEVER slice straight through the operator cab.
 */
export function getCraneBodyCollisionBounds(craneDynamicParts, state = null) {
  if (!craneDynamicParts || !state?.craneType || state.craneType === 'hook_only') return null;
  if (craneDynamicParts.type !== 'slewing_telescopic' && craneDynamicParts.type !== 'slewing') return null;
  const origin = craneDynamicParts.slewOrigin || craneDynamicParts.basePos;
  if (!origin) return null;
  const isCrawler = craneDynamicParts.type === 'slewing';
  return {
    cx: origin.x,
    cz: origin.z,
    halfX: isCrawler ? 3.5 : 3.2,
    halfZ: isCrawler ? 3.4 : 4.2,
    topY: isCrawler ? 4.4 : 4.0
  };
}

/**
 * Enforces solid-body separation between suspended cargo and the 3D crane cab/superstructure.
 * Works seamlessly in BOTH Rapier3D dynamic_event and normal_hoist modes (zero cab-slicing ghost loads!).
 */
export function enforceCraneCargoCollisionGuard({
  bridge = null,
  craneDynamicParts = null,
  state = null,
  phy = null,
  impactFx = null
} = {}) {
  const bounds = getCraneBodyCollisionBounds(craneDynamicParts, state);
  if (!bounds || !phy) return { collided: false, penetrationM: 0 };

  const L = Number(state?.L) || 6, W = Number(state?.W) || 2.4, H = Number(state?.H) || 2.4;
  const cTf = bridge?.ready && bridge.bodyIds?.has('cargo') ? bridge.getTransform('cargo') : null;
  const cPos = cTf ? cTf.position : phy.cargoPos;
  if (!cPos) return { collided: false, penetrationM: 0 };

  // Compute approximate cargo horizontal radius & vertical span
  const cargoBottomY = cPos.y - H * 0.5;
  if (cargoBottomY >= bounds.topY) return { collided: false, penetrationM: 0 };

  const yaw = THREE.MathUtils.degToRad(Number(state?.cargoYawDeg) || 0);
  const absCos = Math.abs(Math.cos(yaw)), absSin = Math.abs(Math.sin(yaw));
  const cHx = (L * 0.5) * absCos + (W * 0.5) * absSin;
  const cHz = (L * 0.5) * absSin + (W * 0.5) * absCos;

  const dx = cPos.x - bounds.cx;
  const dz = cPos.z - bounds.cz;
  const ox = (bounds.halfX + cHx) - Math.abs(dx);
  const oz = (bounds.halfZ + cHz) - Math.abs(dz);
  const oy = bounds.topY - cargoBottomY;

  if (ox <= 0 || oz <= 0 || oy <= 0) {
    phy.craneCollision = false;
    return { collided: false, penetrationM: 0 };
  }

  phy.craneCollision = true;
  let pushX = 0, pushY = 0, pushZ = 0, pen = 0;
  if (oy <= ox && oy <= oz && oy < 1.2) {
    pushY = oy + 0.04;
    pen = oy;
  } else if (ox <= oz) {
    pushX = (dx >= 0 ? 1 : -1) * (ox + 0.05);
    pen = ox;
  } else {
    pushZ = (dz >= 0 ? 1 : -1) * (oz + 0.05);
    pen = oz;
  }

  if (cTf && bridge.backend.setTranslation) {
    bridge.backend.setTranslation('cargo', { x: cPos.x + pushX, y: cPos.y + pushY, z: cPos.z + pushZ }, true);
    if (bridge.backend.setLinvel && cTf.linvel) {
      bridge.backend.setLinvel('cargo', {
        x: pushX ? Math.sign(pushX) * Math.max(0.8, Math.abs(cTf.linvel.x) * 0.45) : cTf.linvel.x * 0.7,
        y: pushY ? Math.max(0.5, Math.abs(cTf.linvel.y) * 0.35) : cTf.linvel.y,
        z: pushZ ? Math.sign(pushZ) * Math.max(0.8, Math.abs(cTf.linvel.z) * 0.45) : cTf.linvel.z * 0.7
      }, true);
    }
  } else if (phy.cargoPos) {
    phy.cargoPos.x += pushX;
    phy.cargoPos.y += pushY;
    phy.cargoPos.z += pushZ;
  }

  phy.damagePct = Math.min(100, Math.max(phy.damagePct || 0, Math.round(18 + pen * 22)));
  impactFx?.triggerImpactBurst?.({
    origin: { x: bounds.cx + Math.sign(dx || 1) * bounds.halfX, y: Math.max(1.2, cPos.y), z: bounds.cz + Math.sign(dz || 1) * bounds.halfZ },
    intensity: 1.2, emitSparks: true, emitDust: false
  });
  return { collided: true, penetrationM: +pen.toFixed(3) };
}

/**
 * Computes tangential pendulum swing velocity kick when slewing the crane boom,
 * giving real centrifugal/inertial cargo sway instead of rigid teleport rotation.
 */
export function computeSlewPendulumKick({ prevSlewDeg = 0, curSlewDeg = 0, radiusM = 8, dt = 1 / 60 } = {}) {
  let dDeg = curSlewDeg - prevSlewDeg;
  while (dDeg > 180) dDeg -= 360;
  while (dDeg < -180) dDeg += 360;
  if (Math.abs(dDeg) < 0.05) return { vx: 0, vz: 0, omegaRadS: 0 };
  const omega = THREE.MathUtils.degToRad(dDeg) / Math.max(1 / 120, dt);
  const vTan = THREE.MathUtils.clamp(omega * Math.max(2, radiusM) * 0.18, -3.5, 3.5);
  const rad = THREE.MathUtils.degToRad(curSlewDeg);
  return { vx: -Math.sin(rad) * vTan, vz: Math.cos(rad) * vTan, omegaRadS: +omega.toFixed(3) };
}
