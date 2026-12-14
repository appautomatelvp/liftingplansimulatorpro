// @purpose: Hồ sơ vật lý SI thuần AAA (trọng lượng thực 18 Đầu kéo + 32 Rơ-moóc, CoG thực, 5+4 Compound Colliders tới từng bánh xe, Hard Floor Guard & công thức lực bứt Kingpin)
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M, TWISTLOCK_CORNER_IDS } from './TrailerTwistlockInterlock.js';

export const KINGPIN_LIMITS_DEG = Object.freeze({ pitchMin: -25, pitchMax: 18, rollMax: 12, yawMax: 65 });
export const KINGPIN_BREAK_FORCE_N = 125000; // 125 kN (~12.7 t) vertical shear/pull-out limit for 2" fifth-wheel jaw
export const HAZARD_CODE_LOCKED_LIFT = 'TWISTLOCK_LOCKED_LIFT_HAZARD';
export const HAZARD_CODE_KINGPIN_SHEARED = 'KINGPIN_SHEARED';

export function rotateVecByQuat(v, q) {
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

export function extractPitchRollDegFromQuat(q) {
  const fwd = rotateVecByQuat({ x: 1, y: 0, z: 0 }, q);
  const right = rotateVecByQuat({ x: 0, y: 0, z: 1 }, q);
  return {
    pitchDeg: +(Math.asin(Math.max(-1, Math.min(1, fwd.y))) * 180 / Math.PI).toFixed(3),
    rollDeg: +(Math.asin(Math.max(-1, Math.min(1, right.y))) * 180 / Math.PI).toFixed(3)
  };
}

/** Real-world curb mass (kg) for all 18 Tractors (4x2: 6.8-7.5t, 6x4: 8.4-9.6t, 8x4/10x4: 11.2-13.2t) */
export function resolveTractorRealMassKg(tractor) {
  const id = String(tractor?.id || '').toUpperCase();
  if (id.includes('10X4')) return 13200;
  if (id.includes('8X8')) return 12800;
  if (id.includes('8X6')) return 12200;
  if (id.includes('8X4') || id.includes('SLT')) return 11600;
  if (id.includes('6X6')) return 9600;
  if (id.includes('ROAD_TRAIN')) return 9400;
  if (id.includes('SLEEPER')) return 9100;
  if (id.includes('6X4_HEAVY') || id.includes('VN_ASIA')) return 8800;
  if (id.includes('6X4')) return 8500;
  if (id.includes('6X2') || id.includes('STINGER')) return 8400;
  if (id.includes('4X4')) return 7400;
  if (id.includes('4X2_STANDARD')) return 7200;
  if (id.includes('4X2_LOWDECK')) return 7050;
  if (id.includes('PORT_TERMINAL')) return 6800;
  return 6500;
}

/** Real-world tare mass (kg) for all 32 Trailers (20ft skel: 3.6-4.2t, 40/45ft skel: 5.5-6.4t, flatbed: 7-8.2t, lowboy: 10.5-16t) */
export function resolveTrailerRealMassKg(trailer) {
  const id = String(trailer?.id || '').toUpperCase();
  const L = Number(trailer?.dimsM?.L) || 12.2;
  if (id.includes('SPMT_6AXLE')) return 15800;
  if (id.includes('LOWBED_5AXLE')) return 13800;
  if (id.includes('RGN_LOWBOY')) return 12400;
  if (id.includes('STEP_DECK') || id.includes('AUTO_TRANSPORTER')) return 9200;
  if (id.includes('DRY_VAN') || id.includes('REEFER') || id.includes('WALKING_FLOOR')) return 8400;
  if (id.includes('FLATBED') || id.includes('DROPSIDE') || id.includes('STEEL_COIL') || id.includes('CURTAINSIDER') || id.includes('WING_VAN')) return 7600;
  if (id.includes('TANKER_') || id.includes('DUMP') || id.includes('HOPPER') || id.includes('LOGGING')) return 7400;
  if (id.includes('SKELETON_20FT') || id.includes('ISO_TANK_20FT')) return L <= 8.5 ? 3800 : 4150;
  if (id.includes('PORT_BOMB_CART') || id.includes('EXTENDABLE')) return 6350;
  if (id.includes('SKELETON_40FT') || id.includes('GOOSENECK_40FT') || id.includes('CONTAINER_TIPPER') || id.includes('PORT_ROLL')) return 5800;
  return L <= 8.5 ? 4000 : 6100;
}

/** Builds 4-box Trailer or 5-box Tractor Compound Colliders strictly in CoG-centered local coordinates */
export function buildVehicleCompoundColliders(role, spec) {
  if (role === 'trailer') {
    const { bodyOrigin, deckTopY, tractorChassisTopY, kpWorldX, kpWorldY, trMinX, trMaxX, W, L } = spec;
    const deckThick = Math.min(0.24, Math.max(0.14, deckTopY - tractorChassisTopY - 0.06));
    const deckLen = Math.max(4.0, trMaxX - trMinX);
    const deckMidX = 0.5 * (trMinX + trMaxX);
    const bogieH = Math.max(0.45, deckTopY - deckThick - 0.02);
    const bogieX = trMinX + Math.min(2.4, L * 0.23);
    const kpRelX = kpWorldX - bodyOrigin.x;
    return [
      // 1. Main deck bolster (top flush at exact deckTopY -> 0mm cargo penetration!)
      { name: 'trailer_deck', halfExtents: { x: +(deckLen * 0.495).toFixed(3), y: +(deckThick * 0.5).toFixed(3), z: +(W * 0.46).toFixed(3) }, offset: { x: +(deckMidX - bodyOrigin.x).toFixed(4), y: +(deckTopY - deckThick * 0.5 - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.78, restitution: 0.08 },
      // 2. Front gooseneck neck beam (clears tractor chassis top by >= 60mm)
      { name: 'trailer_gooseneck', halfExtents: { x: 0.95, y: 0.09, z: +(W * 0.34).toFixed(3) }, offset: { x: +kpRelX.toFixed(4), y: +(Math.max(kpWorldY + 0.13, deckTopY - 0.12) - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.72, restitution: 0.08 },
      // 3. Rear axle bogie + tires (bottom flush at exact Y = 0.000 m!)
      { name: 'trailer_rear_bogie', halfExtents: { x: +(Math.min(1.9, L * 0.18)).toFixed(3), y: +(bogieH * 0.5).toFixed(3), z: +(W * 0.46).toFixed(3) }, offset: { x: +(bogieX - bodyOrigin.x).toFixed(4), y: +(bogieH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.88, restitution: 0.10 },
      // 4. Landing gear & rear bumper (clears ground by 0.28m so front load rests on Fifth-Wheel)
      { name: 'trailer_landing_gear', halfExtents: { x: 0.42, y: +Math.max(0.22, (deckTopY - deckThick - 0.28) * 0.5).toFixed(3), z: +(W * 0.38).toFixed(3) }, offset: { x: +(kpRelX - 1.95).toFixed(4), y: +(0.28 + Math.max(0.22, (deckTopY - deckThick - 0.28) * 0.5) - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.75, restitution: 0.08 }
    ];
  }

  // 5-box Tractor Compound Colliders (Cab+Bumper, Rear Chassis+5thWheel, Front Wheels Y=0, Rear Wheels Y=0, Fuel/Steps)
  const { bodyOrigin, wx0, minLocalX, maxLocalX, cabRearLocalX, chassisTopY, H, W } = spec;
  const wheelR = Math.min(0.46, chassisTopY * 0.52);
  const frontAxleX = wx0 + maxLocalX - 1.05;
  const rearAxleX = wx0 + minLocalX + 1.05;
  const cabStart = wx0 + cabRearLocalX + 0.10;
  const cabEnd = wx0 + maxLocalX;
  const cabLen = Math.max(1.5, cabEnd - cabStart);
  const cabH = Math.max(1.45, H - chassisTopY - 0.10);
  const chassisMin = wx0 + minLocalX;
  const chassisMid = 0.5 * (chassisMin + cabEnd);
  return [
    // 1. Cab + Front Bumper
    { name: 'tractor_cab_bumper', halfExtents: { x: +(cabLen * 0.49).toFixed(3), y: +(cabH * 0.5).toFixed(3), z: +(W * 0.45).toFixed(3) }, offset: { x: +(0.5 * (cabStart + cabEnd) - bodyOrigin.x).toFixed(4), y: +(chassisTopY + 0.06 + cabH * 0.5 - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.65, restitution: 0.12 },
    // 2. Rear Chassis & Fifth-Wheel Deck (top strictly below trailer deck!)
    { name: 'tractor_chassis_fifthwheel', halfExtents: { x: +((cabEnd - chassisMin) * 0.48).toFixed(3), y: +(chassisTopY * 0.26).toFixed(3), z: +(W * 0.40).toFixed(3) }, offset: { x: +(chassisMid - bodyOrigin.x).toFixed(4), y: +(chassisTopY * 0.74 - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.80, restitution: 0.10 },
    // 3. Front Steer Wheels (bottom flush at exact Y = 0.000 m!)
    { name: 'tractor_front_wheels', halfExtents: { x: 0.56, y: +wheelR.toFixed(4), z: +(W * 0.46).toFixed(3) }, offset: { x: +(frontAxleX - bodyOrigin.x).toFixed(4), y: +(wheelR - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.90, restitution: 0.12 },
    // 4. Rear Drive Wheels (bottom flush at exact Y = 0.000 m!)
    { name: 'tractor_rear_wheels', halfExtents: { x: 0.88, y: +wheelR.toFixed(4), z: +(W * 0.46).toFixed(3) }, offset: { x: +(rearAxleX - bodyOrigin.x).toFixed(4), y: +(wheelR - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.90, restitution: 0.12 },
    // 5. Mid Fuel Tanks & Boarding Steps
    { name: 'tractor_fuel_steps', halfExtents: { x: 0.65, y: 0.24, z: +(W * 0.44).toFixed(3) }, offset: { x: +(0.5 * (frontAxleX + rearAxleX) - bodyOrigin.x).toFixed(4), y: +(0.52 - bodyOrigin.y).toFixed(4), z: 0 }, friction: 0.75, restitution: 0.10 }
  ];
}

export function buildTrailerPhysicsProfile(rig) {
  const tr = rig?.trailer || {};
  const tf = rig?.transform || { rigPos: [0, 0, 0], deckY: 1.45, kpInRig: [0, 1.18, 5.2], deckCenterZ: 0 };
  const L = Math.max(6.0, Number(tr.dimsM?.L) || 12.2);
  const W = Math.max(2.3, Number(tr.dimsM?.W) || 2.66);
  const seatOff = (Number(tr.twCount) || 0) >= 4 ? TWISTLOCK_HOUSING_SEAT_OFFSET_M : 0;
  const deckTopY = (Number(tf.deckY) || 1.45) + seatOff;
  const massKg = resolveTrailerRealMassKg(tr);

  const wx0 = tf.rigPos[0];
  const wz0 = tf.rigPos[2];
  const kpSrc = (tf.couplingCheck?.isRoro3Piece && tf.anchorWorldInRig) ? tf.anchorWorldInRig : (tf.kpInRig || [0, 1.18, 5.2]);
  const kpWorldX = wx0 + (kpSrc[2] ?? 5.0);
  const kpWorldY = Number(kpSrc[1]) || 1.18;
  const kpWorldZ = wz0 - (kpSrc[0] ?? 0);
  const rearShiftX = -(tf.deckCenterZ || 0);
  const trMinX = wx0 + rearShiftX + (Number(tr.minZ) || -L * 0.5);
  const trMaxX = Math.min(wx0 + rearShiftX + (Number(tr.frontZ) || L * 0.5), kpWorldX + 0.85);
  const tractorChassisTopY = Math.min(0.88, Math.max(0.62, kpWorldY - 0.14));

  // Real Trailer CoG sits 57% aft from front nose, Y ≈ 0.84 m (RigidBody origin === worldCoG!)
  const bodyOrigin = { x: +(trMaxX - (trMaxX - trMinX) * 0.57).toFixed(4), y: +(Math.min(0.92, Math.max(0.76, deckTopY * 0.62))).toFixed(4), z: +wz0.toFixed(4) };
  const compoundBoxes = buildVehicleCompoundColliders('trailer', { bodyOrigin, deckTopY, tractorChassisTopY, kpWorldX, kpWorldY, trMinX, trMaxX, W, L });
  return {
    rigId: rig?.rigId || 'A', massKg, dims: { l: L, w: W, h: deckTopY },
    deckTopY, tractorChassisTopY, bodyOrigin, meshOriginWorld: { x: wx0, y: 0, z: wz0 },
    comLocal: { x: 0, y: 0, z: 0 },
    kingpinWorld: { x: +kpWorldX.toFixed(4), y: +kpWorldY.toFixed(4), z: +kpWorldZ.toFixed(4) },
    kingpinLocal: { x: +(kpWorldX - bodyOrigin.x).toFixed(4), y: +(kpWorldY - bodyOrigin.y).toFixed(4), z: +(kpWorldZ - bodyOrigin.z).toFixed(4) },
    compoundBoxes
  };
}

export function buildTractorPhysicsProfile(rig, trailerProfile) {
  const tr = rig?.tractor || {};
  const tf = rig?.transform || { rigPos: [0, 0, 0], tractorLocal: [0, 0, 5.5] };
  const L = Math.max(4.2, Number(tr.dimsM?.L) || 6.3);
  const W = Math.max(2.3, Math.min(2.65, Number(tr.dimsM?.W) || 2.55));
  const H = Math.max(2.6, Number(tr.dimsM?.H) || 3.8);
  const massKg = resolveTractorRealMassKg(tr);

  const wx0 = tf.rigPos[0] + (tf.tractorLocal?.[2] ?? 5.5);
  const wz0 = tf.rigPos[2] - (tf.tractorLocal?.[0] ?? 0);
  const kp = trailerProfile.kingpinWorld;
  const chassisTopY = trailerProfile.tractorChassisTopY || 0.86;
  const cabRearLocalX = Number(tr.cabRearZ ?? 0.35);
  const maxLocalX = Number(tr.maxZ ?? (L * 0.5));
  const minLocalX = Number(tr.chassisMinZ ?? (-L * 0.5));

  // Real Engine+Cab CoG sits 1.65-2.15m AHEAD of Fifth-Wheel at Y ≈ 1.05m -> natural 20°-35° nose-down hang pitch!
  const cogWorldX = Math.min(wx0 + maxLocalX - 0.55, Math.min(kp.x + 2.15, Math.max(kp.x + 1.65, wx0 + maxLocalX * 0.35)));
  const bodyOrigin = { x: +cogWorldX.toFixed(4), y: 1.05, z: +wz0.toFixed(4) };
  const compoundBoxes = buildVehicleCompoundColliders('tractor', { bodyOrigin, wx0, minLocalX, maxLocalX, cabRearLocalX, chassisTopY, H, W });
  const frontAxleWorldX = wx0 + maxLocalX - 1.05;
  const rearAxleWorldX = wx0 + minLocalX + 1.05;
  return {
    rigId: rig?.rigId || 'A', massKg, dims: { l: L, w: W, h: H },
    bodyOrigin, meshOriginWorld: { x: wx0, y: 0, z: wz0 },
    comLocal: { x: 0, y: 0, z: 0 },
    kingpinWorld: { ...kp },
    kingpinLocal: { x: +(kp.x - bodyOrigin.x).toFixed(4), y: +(kp.y - bodyOrigin.y).toFixed(4), z: +(kp.z - bodyOrigin.z).toFixed(4) },
    compoundBoxes,
    rearAxleProbeLocal: { x: +(rearAxleWorldX - bodyOrigin.x).toFixed(4), y: -bodyOrigin.y, z: 0 },
    frontAxleProbeLocal: { x: +(frontAxleWorldX - bodyOrigin.x).toFixed(4), y: -bodyOrigin.y, z: 0 }
  };
}

/** Exact minimum world Y across all 8 corners of every compound box collider (Hard Floor Guard!) */
export function computeLowestCompoundWorldY(compoundBoxes, tf) {
  let minY = Infinity;
  const q = tf.quaternion;
  const p = tf.position;
  for (const box of compoundBoxes) {
    const o = box.offset;
    const h = box.halfExtents;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const r = rotateVecByQuat({ x: o.x + sx * h.x, y: o.y + sy * h.y, z: o.z + sz * h.z }, q);
          const wy = p.y + r.y;
          if (wy < minY) minY = wy;
        }
      }
    }
  }
  return Number.isFinite(minY) ? minY : 0;
}

export function buildTwistlockCornerJointSpecs({ cargoPos, cargoL, trailerProfile, lockedCornerIds = [] }) {
  const halfX = cargoL >= 13.0 ? 6.7785 : (cargoL >= 9.0 ? 5.9925 : 2.9265);
  const halfZ = 1.1295;
  const cornerMap = { FL: [halfX, halfZ], FR: [halfX, -halfZ], RL: [-halfX, halfZ], RR: [-halfX, -halfZ] };
  const yWorld = trailerProfile.deckTopY;
  const mx = trailerProfile.meshOriginWorld.x;
  const mz = trailerProfile.meshOriginWorld.z;
  return TWISTLOCK_CORNER_IDS.filter((cid) => lockedCornerIds.includes(cid)).map((cid) => {
    const [cx, cz] = cornerMap[cid];
    const wx = mx + cx;
    const wz = mz + cz;
    return {
      cornerId: cid,
      anchorCargo: { x: +(wx - cargoPos.x).toFixed(4), y: +(yWorld - cargoPos.y).toFixed(4), z: +(wz - cargoPos.z).toFixed(4) },
      anchorTrailer: { x: +(wx - trailerProfile.bodyOrigin.x).toFixed(4), y: +(yWorld - trailerProfile.bodyOrigin.y).toFixed(4), z: +(wz - trailerProfile.bodyOrigin.z).toFixed(4) }
    };
  });
}

export function evaluateTransportArticulation({ trailerTf, tractorTf, trailerProfile, tractorProfile, lockedCount = 0, addedHookLoadT = 0, kingpinSheared = false, kingpinStressPct = 0 }) {
  const trailerMinY = +Math.max(0, computeLowestCompoundWorldY(trailerProfile.compoundBoxes, trailerTf)).toFixed(4);
  const tractorMinY = +Math.max(0, computeLowestCompoundWorldY(tractorProfile.compoundBoxes, tractorTf)).toFixed(4);
  const rearW = rotateVecByQuat(tractorProfile.rearAxleProbeLocal, tractorTf.quaternion);
  const frontW = rotateVecByQuat(tractorProfile.frontAxleProbeLocal, tractorTf.quaternion);
  const kpTrW = rotateVecByQuat(trailerProfile.kingpinLocal, trailerTf.quaternion);
  const kpTcW = rotateVecByQuat(tractorProfile.kingpinLocal, tractorTf.quaternion);
  const kingpinSeparationM = +Math.hypot(
    (trailerTf.position.x + kpTrW.x) - (tractorTf.position.x + kpTcW.x),
    (trailerTf.position.y + kpTrW.y) - (tractorTf.position.y + kpTcW.y),
    (trailerTf.position.z + kpTrW.z) - (tractorTf.position.z + kpTcW.z)
  ).toFixed(4);
  const trAng = extractPitchRollDegFromQuat(trailerTf.quaternion);
  const tcAng = extractPitchRollDegFromQuat(tractorTf.quaternion);
  const kingpinPitchDeg = +(trAng.pitchDeg - tcAng.pitchDeg).toFixed(3);
  const kingpinRollDeg = +(trAng.rollDeg - tcAng.rollDeg).toFixed(3);
  const hazardActive = kingpinSheared || (lockedCount > 0 && (trailerMinY > 0.03 || addedHookLoadT > 0.5));
  return {
    trailerMinY, tractorMinY,
    tractorRearAxleY: +Math.max(0, tractorTf.position.y + rearW.y).toFixed(4),
    tractorFrontAxleY: +Math.max(0, tractorTf.position.y + frontW.y).toFixed(4),
    trailerPitchDeg: trAng.pitchDeg, tractorPitchDeg: tcAng.pitchDeg,
    kingpinPitchDeg, kingpinRollDeg, kingpinSeparationM,
    kingpinSheared: Boolean(kingpinSheared), kingpinStressPct: +Math.min(100, Math.max(0, kingpinStressPct)).toFixed(1),
    addedHookLoadT: +Math.max(0, addedHookLoadT).toFixed(3),
    hazardActive,
    hazardCode: kingpinSheared ? HAZARD_CODE_KINGPIN_SHEARED : (hazardActive ? HAZARD_CODE_LOCKED_LIFT : null)
  };
}
