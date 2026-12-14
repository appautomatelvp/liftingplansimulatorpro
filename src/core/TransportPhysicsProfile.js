// @purpose: Hồ sơ vật lý SI thuần (khối lượng thực, CoG, Compound Box Colliders rắn 100%, tọa độ khớp Kingpin & góc Pitch/Roll) cho Đầu kéo & Rơ-moóc (0 DOM, 0 Three.js)
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M, TWISTLOCK_CORNER_IDS } from './TrailerTwistlockInterlock.js';

export const KINGPIN_LIMITS_DEG = Object.freeze({ pitchMax: 18, rollMax: 12, yawMax: 65 });
export const HAZARD_CODE_LOCKED_LIFT = 'TWISTLOCK_LOCKED_LIFT_HAZARD';

function rotateVecByQuat(v, q) {
  const x = v.x, y = v.y, z = v.z;
  const qx = q.x || 0, qy = q.y || 0, qz = q.z || 0, qw = q.w !== undefined ? q.w : 1;
  const ix = qw * x + qy * z - qz * y;
  const iy = qw * y + qz * x - qx * z;
  const iz = qw * z + qx * y - qy * x;
  const iw = -qx * x - qy * y - qz * z;
  return {
    x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
    y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
    z: iz * qw + iw * -qz + ix * -qy - iy * -qx
  };
}

/** Extracts pitch (rotation around world Z for +X-forward vehicle) and roll (around world X) in degrees */
export function extractPitchRollDegFromQuat(q) {
  const fwd = rotateVecByQuat({ x: 1, y: 0, z: 0 }, q);
  const right = rotateVecByQuat({ x: 0, y: 0, z: 1 }, q);
  const pitchRad = Math.asin(Math.max(-1, Math.min(1, fwd.y)));
  const rollRad = Math.asin(Math.max(-1, Math.min(1, right.y)));
  return {
    pitchDeg: +(pitchRad * 180 / Math.PI).toFixed(3),
    rollDeg: +(rollRad * 180 / Math.PI).toFixed(3)
  };
}

export function buildTrailerPhysicsProfile(rig) {
  const tr = rig?.trailer || {};
  const tf = rig?.transform || { rigPos: [0, 0, 0], deckY: 1.45, kpInRig: [0, 1.18, 5.2], deckCenterZ: 0 };
  const L = Math.max(6.0, Number(tr.dimsM?.L) || 12.2);
  const W = Math.max(2.3, Number(tr.dimsM?.W) || 2.66);
  const seatOff = (Number(tr.twCount) || 0) >= 4 ? TWISTLOCK_HOUSING_SEAT_OFFSET_M : 0;
  const deckTopY = (Number(tf.deckY) || 1.45) + seatOff;
  const massKg = L <= 8.5 ? 5800 : (L >= 13.5 ? 8400 : 7200);

  // Remember RigGroup rotates native +Z -> world +X and native +X -> world -Z
  const wx0 = tf.rigPos[0];
  const wz0 = tf.rigPos[2];
  const kpWorldX = wx0 + (tf.kpInRig?.[2] ?? 5.0);
  const kpWorldY = Number(tf.kpInRig?.[1]) || 1.18;
  const kpWorldZ = wz0 - (tf.kpInRig?.[0] ?? 0);

  // Trailer body origin sits at world (wx0, deckTopY * 0.5, wz0)
  const bodyOrigin = { x: wx0, y: +(deckTopY * 0.5).toFixed(4), z: wz0 };
  const rearShiftX = -(tf.deckCenterZ || 0);
  // Guarantee >= 60mm vertical separation between tractor chassis top and trailer deck/gooseneck bottom
  const tractorChassisTopY = Math.min(0.88, Math.max(0.62, kpWorldY - 0.14));
  const deckThick = Math.min(0.24, Math.max(0.14, deckTopY - tractorChassisTopY - 0.06));
  const bogieH = Math.max(0.45, deckTopY - deckThick - 0.02);
  // Clamp trailer deck front edge so it stays cleanly behind tractor cab (0mm static intersection)
  const trMinLocalX = rearShiftX + (Number(tr.minZ) || -L * 0.5);
  const trMaxLocalX = Math.min(rearShiftX + (Number(tr.frontZ) || L * 0.5), (kpWorldX - bodyOrigin.x) + 0.85);
  const deckLenX = Math.max(4.0, trMaxLocalX - trMinLocalX);
  const deckMidX = 0.5 * (trMinLocalX + trMaxLocalX);

  const compoundBoxes = [
    // 1. Main structural deck / bolster plane (top flush at exact deckTopY -> 0mm cargo penetration!)
    {
      name: 'trailer_deck',
      halfExtents: { x: +(deckLenX * 0.49).toFixed(3), y: +(deckThick * 0.5).toFixed(3), z: +(W * 0.46).toFixed(3) },
      offset: { x: +deckMidX.toFixed(3), y: +(deckTopY - deckThick * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.72,
      restitution: 0.05
    },
    // 2. Rear bogie / wheel assembly (strictly behind tractor rear tail; bottom flush at Y = 0.000 m!)
    {
      name: 'trailer_rear_bogie',
      halfExtents: { x: +(Math.min(1.9, L * 0.18)).toFixed(3), y: +(bogieH * 0.5).toFixed(3), z: +(W * 0.46).toFixed(3) },
      offset: { x: +(trMinLocalX + Math.min(2.4, L * 0.24)).toFixed(3), y: +(bogieH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.88,
      restitution: 0.03
    }
  ];

  // Tire contact probe points in trailer local coordinates (bottom at y = -bodyOrigin.y -> Y=0 world)
  const bogieX = trMinLocalX + Math.min(2.4, L * 0.24);
  const tireProbesLocal = [
    { x: bogieX - 0.9, y: -bodyOrigin.y, z: W * 0.44 },
    { x: bogieX - 0.9, y: -bodyOrigin.y, z: -W * 0.44 },
    { x: bogieX + 0.9, y: -bodyOrigin.y, z: W * 0.44 },
    { x: bogieX + 0.9, y: -bodyOrigin.y, z: -W * 0.44 }
  ];

  return {
    rigId: rig?.rigId || 'A',
    massKg,
    dims: { l: L, w: W, h: deckTopY },
    deckTopY,
    tractorChassisTopY,
    bodyOrigin,
    comLocal: { x: +(deckMidX - deckLenX * 0.12).toFixed(3), y: -0.06, z: 0 },
    kingpinWorld: { x: +kpWorldX.toFixed(4), y: +kpWorldY.toFixed(4), z: +kpWorldZ.toFixed(4) },
    kingpinLocal: {
      x: +(kpWorldX - bodyOrigin.x).toFixed(4),
      y: +(kpWorldY - bodyOrigin.y).toFixed(4),
      z: +(kpWorldZ - bodyOrigin.z).toFixed(4)
    },
    compoundBoxes,
    tireProbesLocal
  };
}

export function buildTractorPhysicsProfile(rig, trailerProfile) {
  const tr = rig?.tractor || {};
  const tf = rig?.transform || { rigPos: [0, 0, 0], tractorLocal: [0, 0, 5.5] };
  const L = Math.max(4.5, Number(tr.dimsM?.L) || 6.3);
  const W = Math.max(2.3, Math.min(2.65, Number(tr.dimsM?.W) || 2.55));
  const H = Math.max(2.6, Number(tr.dimsM?.H) || 3.8);
  const massKg = Math.max(7500, Math.min(9500, Number(tr.curbKg) || 8200));

  const wx0 = tf.rigPos[0] + (tf.tractorLocal?.[2] ?? 5.5);
  const wz0 = tf.rigPos[2] - (tf.tractorLocal?.[0] ?? 0);
  const chassisTopY = trailerProfile.tractorChassisTopY || 0.86;
  const bodyOrigin = { x: +wx0.toFixed(4), y: +(chassisTopY * 0.5).toFixed(4), z: +wz0.toFixed(4) };
  const kp = trailerProfile.kingpinWorld;

  const cabRearLocalX = Number(tr.cabRearZ ?? 0.35);
  const maxLocalX = Number(tr.maxZ ?? (L * 0.5));
  const minLocalX = Number(tr.chassisMinZ ?? (-L * 0.5));
  const cabLen = Math.max(1.6, maxLocalX - cabRearLocalX - 0.12);
  const cabCenterX = cabRearLocalX + 0.12 + cabLen * 0.5;
  const cabH = Math.max(1.4, H - chassisTopY - 0.12);

  const compoundBoxes = [
    // 1. Solid Tractor Chassis + Drive/Steer Tires (bottom flush at exact Y = 0.000 m, top below trailer deck!)
    {
      name: 'tractor_chassis',
      halfExtents: { x: +((maxLocalX - minLocalX) * 0.48).toFixed(3), y: +(chassisTopY * 0.5).toFixed(4), z: +(W * 0.44).toFixed(3) },
      offset: { x: +(0.5 * (maxLocalX + minLocalX)).toFixed(3), y: 0, z: 0 },
      friction: 0.92,
      restitution: 0.03
    },
    // 2. Solid Tractor Cab (cleanly ahead of trailer front by >= 0.65 m swing gap; prevents cargo/cable slicing cab!)
    {
      name: 'tractor_cab',
      halfExtents: { x: +(cabLen * 0.48).toFixed(3), y: +(cabH * 0.5).toFixed(3), z: +(W * 0.45).toFixed(3) },
      offset: { x: +cabCenterX.toFixed(3), y: +(chassisTopY + 0.08 + cabH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 },
      friction: 0.55,
      restitution: 0.06
    }
  ];

  // Heavy front engine CoG sits forward toward front steer axle (+X) so rear drive axles lift off when kingpin pulls up!
  const frontAxleLocalX = maxLocalX - 1.05;
  const rearAxleLocalX = minLocalX + 1.05;
  return {
    rigId: rig?.rigId || 'A',
    massKg,
    dims: { l: L, w: W, h: H },
    bodyOrigin,
    comLocal: { x: +(frontAxleLocalX * 0.72).toFixed(3), y: 0.05, z: 0 },
    kingpinLocal: {
      x: +(kp.x - bodyOrigin.x).toFixed(4),
      y: +(kp.y - bodyOrigin.y).toFixed(4),
      z: +(kp.z - bodyOrigin.z).toFixed(4)
    },
    compoundBoxes,
    rearAxleProbeLocal: { x: +rearAxleLocalX.toFixed(3), y: -bodyOrigin.y, z: 0 },
    frontAxleProbeLocal: { x: +frontAxleLocalX.toFixed(3), y: -bodyOrigin.y, z: 0 }
  };
}

export function buildTwistlockCornerJointSpecs({ cargoPos, cargoL, trailerProfile, lockedCornerIds = [] }) {
  const halfX = cargoL >= 13.0 ? 6.7785 : (cargoL >= 9.0 ? 5.9925 : 2.9265);
  const halfZ = 1.1295;
  const cornerMap = {
    FL: [halfX, halfZ],
    FR: [halfX, -halfZ],
    RL: [-halfX, halfZ],
    RR: [-halfX, -halfZ]
  };
  const yWorld = trailerProfile.deckTopY;
  const out = [];
  for (const cid of TWISTLOCK_CORNER_IDS) {
    if (!lockedCornerIds.includes(cid)) continue;
    const [cx, cz] = cornerMap[cid];
    const wx = trailerProfile.bodyOrigin.x + cx;
    const wz = trailerProfile.bodyOrigin.z + cz;
    out.push({
      cornerId: cid,
      anchorCargo: { x: +(wx - cargoPos.x).toFixed(4), y: +(yWorld - cargoPos.y).toFixed(4), z: +(wz - cargoPos.z).toFixed(4) },
      anchorTrailer: { x: +(wx - trailerProfile.bodyOrigin.x).toFixed(4), y: +(yWorld - trailerProfile.bodyOrigin.y).toFixed(4), z: +(wz - trailerProfile.bodyOrigin.z).toFixed(4) }
    });
  }
  return out;
}

export function evaluateTransportArticulation({ trailerTf, tractorTf, trailerProfile, tractorProfile, lockedCount = 0, addedHookLoadT = 0 }) {
  let trailerMinY = Infinity;
  for (const p of trailerProfile.tireProbesLocal) {
    const r = rotateVecByQuat(p, trailerTf.quaternion);
    const wy = trailerTf.position.y + r.y;
    if (wy < trailerMinY) trailerMinY = wy;
  }
  const rearW = rotateVecByQuat(tractorProfile.rearAxleProbeLocal, tractorTf.quaternion);
  const frontW = rotateVecByQuat(tractorProfile.frontAxleProbeLocal, tractorTf.quaternion);
  const tractorRearAxleY = +(tractorTf.position.y + rearW.y).toFixed(4);
  const tractorFrontAxleY = +(tractorTf.position.y + frontW.y).toFixed(4);

  const trAng = extractPitchRollDegFromQuat(trailerTf.quaternion);
  const tcAng = extractPitchRollDegFromQuat(tractorTf.quaternion);
  const kingpinPitchDeg = +(trAng.pitchDeg - tcAng.pitchDeg).toFixed(3);
  const kingpinRollDeg = +(trAng.rollDeg - tcAng.rollDeg).toFixed(3);
  const hazardActive = lockedCount > 0 && (trailerMinY > 0.03 || addedHookLoadT > 0.5);

  return {
    trailerMinY: +Math.max(0, trailerMinY).toFixed(4),
    tractorRearAxleY: +Math.max(0, tractorRearAxleY).toFixed(4),
    tractorFrontAxleY: +Math.max(0, tractorFrontAxleY).toFixed(4),
    trailerPitchDeg: trAng.pitchDeg,
    tractorPitchDeg: tcAng.pitchDeg,
    kingpinPitchDeg,
    kingpinRollDeg,
    addedHookLoadT: +Math.max(0, addedHookLoadT).toFixed(3),
    hazardActive,
    hazardCode: hazardActive ? HAZARD_CODE_LOCKED_LIFT : null
  };
}
