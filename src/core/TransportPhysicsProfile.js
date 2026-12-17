// @purpose: Hồ sơ vật lý SI thuần AAA (trọng lượng thực 18 Đầu kéo + 32 Rơ-moóc, CoG chuẩn uniformScale ISO-Datum, Compound Colliders khớp 1:1 Three.js, Hard Floor Guard & lực bứt Kingpin)
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M, TWISTLOCK_CORNER_IDS } from './TrailerTwistlockInterlock.js';
import { resolveIsoCornerHoleOffsets, resolveTrailerCargoSeatY } from './TwistlockAlignmentSolver.js';
import { resolveScaledTractorEnvelope } from './IsoFleetScaleNormalizer.js';
import { buildVehicleCompoundColliders } from './TransportColliderDimensionsHelper.js';

export { buildVehicleCompoundColliders };
export const KINGPIN_LIMITS_DEG = Object.freeze({ pitchMin: -25, pitchMax: 18, rollMax: 12, yawMax: 65 });
export const KINGPIN_BREAK_FORCE_N = 125000;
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
  if (id.includes('SKELETON_20FT')) return L <= 8.5 ? 3800 : 4800;
  if (id.includes('ISO_TANK_20FT')) return L <= 8.5 ? 3950 : 7200;
  if (id.includes('PORT_BOMB_CART')) return 6350;
  if (id.includes('EXTENDABLE')) return 7850;
  if (id.includes('SKELETON_40FT') || id.includes('GOOSENECK_40FT') || id.includes('CONTAINER_TIPPER') || id.includes('PORT_ROLL')) return 6800;
  return L <= 8.5 ? 4000 : 6100;
}

export function buildTrailerPhysicsProfile(rig) {
  const tr = rig?.trailer || {};
  const tf = rig?.transform || { rigPos: [0, 0, 0], rigYawRad: -Math.PI * 0.5, deckY: 1.45, kpInRig: [0, 1.18, 5.2], deckCenterZ: 0 };
  const dirX = Math.sin(tf.rigYawRad ?? -Math.PI * 0.5) >= 0 ? 1 : -1;
  const L = Math.max(6.0, Number(tr.dimsM?.L) || 12.2);
  const W = Math.max(2.3, Number(tr.dimsM?.W) || 2.66);
  const rawFrameY = Number(tf.deckY) || 1.45;
  const deckTopY = resolveTrailerCargoSeatY(tr, rawFrameY);
  const frameTopY = deckTopY;
  const seatOff = TWISTLOCK_HOUSING_SEAT_OFFSET_M;
  const massKg = resolveTrailerRealMassKg(tr);

  const wx0 = tf.rigPos[0], wz0 = tf.rigPos[2];
  const kpSrc = (tf.couplingCheck?.isRoro3Piece && tf.anchorWorldInRig) ? tf.anchorWorldInRig : (tf.kpInRig || [0, 1.18, 5.2]);
  const kpWorldX = wx0 + dirX * (kpSrc[2] ?? 5.0);
  const kpWorldY = Number(kpSrc[1]) || 1.18;
  const kpWorldZ = wz0 - dirX * (kpSrc[0] ?? 0);
  const shiftLocalZ = Number.isFinite(tf.cargoAlignOffsetX) ? tf.cargoAlignOffsetX : -(tf.deckCenterZ || 0);
  const rearEndX = wx0 + dirX * (shiftLocalZ + (Number(tr.minZ) || -L * 0.5));
  const frontEndX = wx0 + dirX * (shiftLocalZ + (Number(tr.frontZ) || L * 0.5));
  const lgFrontWorldX = Number.isFinite(tr.landingGearFrontZ) ? (wx0 + dirX * (shiftLocalZ + tr.landingGearFrontZ)) : undefined;
  const apronUndersideY = Number.isFinite(tr.apronUndersideY) ? tr.apronUndersideY : undefined;
  const trMinX = Math.min(rearEndX, frontEndX), trMaxX = Math.max(rearEndX, frontEndX);
  const tractorChassisTopY = Math.min(0.88, Math.max(0.60, kpWorldY - 0.16));
  const H = Number(tr.dimsM?.H) || frameTopY;

  const trId = String(tr?.id || '').toUpperCase();
  const isSymmetricCart = trId.includes('PORT_BOMB_CART') || trId.includes('SPMT') || trId.includes('PORT_ROLL');
  const comRatio = isSymmetricCart ? 0.52 : (L <= 8.5 ? 0.70 : 0.74);
  const bodyOrigin = { x: +(frontEndX - dirX * (trMaxX - trMinX) * 0.57).toFixed(4), y: +(Math.min(0.92, Math.max(0.76, deckTopY * 0.62))).toFixed(4), z: +wz0.toFixed(4) };
  const comLocal = { x: +(-dirX * (trMaxX - trMinX) * (comRatio - 0.57)).toFixed(4), y: -0.18, z: 0 };
  const compoundBoxes = buildVehicleCompoundColliders('trailer', {
    dirX, bodyOrigin, deckTopY, frameTopY, apronUndersideY, tractorChassisTopY,
    kpWorldX, kpWorldY, lgFrontWorldX, trMinX, trMaxX, rearEndX, frontEndX, W, L, H, twCount: tr.twCount
  });
  return {
    rigId: rig?.rigId || 'A', dirX, massKg, dims: { l: L, w: W, h: deckTopY },
    deckTopY, frameTopY, seatOff, tractorChassisTopY, cargoAlignOffsetX: +shiftLocalZ.toFixed(4),
    bodyOrigin, meshOriginWorld: { x: wx0, y: 0, z: wz0 },
    comLocal,
    kingpinWorld: { x: +kpWorldX.toFixed(4), y: +kpWorldY.toFixed(4), z: +kpWorldZ.toFixed(4) },
    kingpinLocal: { x: +(kpWorldX - bodyOrigin.x).toFixed(4), y: +(kpWorldY - bodyOrigin.y).toFixed(4), z: +(kpWorldZ - bodyOrigin.z).toFixed(4) },
    compoundBoxes
  };
}

export function buildTractorPhysicsProfile(rig, trailerProfile) {
  const tr = rig?.tractor || {};
  const tf = rig?.transform || { rigPos: [0, 0, 0], rigYawRad: -Math.PI * 0.5, tractorLocal: [0, 0, 5.5] };
  const dirX = trailerProfile?.dirX ?? (Math.sin(tf.rigYawRad ?? -Math.PI * 0.5) >= 0 ? 1 : -1);
  const env = resolveScaledTractorEnvelope(tr);
  const sc = env.uniformScale;
  const L = Math.max(2.6, env.L);
  const W = Math.max(1.3, Math.min(2.75, env.W));
  const H = Math.max(1.6, env.H);
  const massKg = resolveTractorRealMassKg(tr);

  const wx0 = tf.rigPos[0] + dirX * (tf.tractorLocal?.[2] ?? 5.5);
  const wz0 = tf.rigPos[2] - dirX * (tf.tractorLocal?.[0] ?? 0);
  const kp = trailerProfile.kingpinWorld;
  const chassisTopY = Math.min(env.rearDeckTopY, trailerProfile.tractorChassisTopY || 0.86);
  const cabRearLocalX = env.cabRearZ;
  const maxLocalX = env.maxZ;
  const minLocalX = env.minZ;

  const cabLimit = Math.max(0.35, Math.abs((wx0 + dirX * (maxLocalX - 0.50 * sc)) - kp.x));
  const cogLead = Math.min(cabLimit, Math.min(2.05 * sc, Math.max(1.25 * sc, Math.abs(wx0 + dirX * maxLocalX * 0.35 - kp.x))));
  const cogWorldX = kp.x + dirX * cogLead;
  const bodyOrigin = { x: +cogWorldX.toFixed(4), y: +(1.02 * sc).toFixed(4), z: +wz0.toFixed(4) };
  const compoundBoxes = buildVehicleCompoundColliders('tractor', {
    dirX, bodyOrigin, wx0, minLocalX, maxLocalX, cabRearLocalX, chassisTopY, H, W, uniformScale: sc
  });
  const frontAxleWorldX = wx0 + dirX * (maxLocalX - 0.95 * sc);
  const rearAxleWorldX = wx0 + dirX * (minLocalX + 0.95 * sc);
  return {
    rigId: rig?.rigId || 'A', dirX, massKg, uniformScale: sc, dims: { l: L, w: W, h: H },
    bodyOrigin, meshOriginWorld: { x: wx0, y: 0, z: wz0 },
    comLocal: { x: 0, y: 0, z: 0 },
    kingpinWorld: { ...kp },
    kingpinLocal: { x: +(kp.x - bodyOrigin.x).toFixed(4), y: +(kp.y - bodyOrigin.y).toFixed(4), z: +(kp.z - bodyOrigin.z).toFixed(4) },
    compoundBoxes,
    rearAxleProbeLocal: { x: +(rearAxleWorldX - bodyOrigin.x).toFixed(4), y: -bodyOrigin.y, z: 0 },
    frontAxleProbeLocal: { x: +(frontAxleWorldX - bodyOrigin.x).toFixed(4), y: -bodyOrigin.y, z: 0 }
  };
}

export function computeLowestCompoundWorldY(compoundBoxes, tf) {
  let minY = Infinity;
  const q = tf.quaternion, p = tf.position;
  for (const box of compoundBoxes) {
    const o = box.offset, h = box.halfExtents;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const wy = p.y + rotateVecByQuat({ x: o.x + sx * h.x, y: o.y + sy * h.y, z: o.z + sz * h.z }, q).y;
      if (wy < minY) minY = wy;
    }
  }
  return Number.isFinite(minY) ? minY : 0;
}

export function buildTwistlockCornerJointSpecs({ cargoPos, cargoL, trailer = null, isoCode = '', trailerProfile, lockedCornerIds = [] }) {
  const cornerMap = resolveIsoCornerHoleOffsets({ cargoL, trailer, isoCode }).corners;
  const yWorld = trailerProfile.deckTopY, mx = trailerProfile.meshOriginWorld.x, mz = trailerProfile.meshOriginWorld.z;
  return TWISTLOCK_CORNER_IDS.filter((cid) => lockedCornerIds.includes(cid)).map((cid) => {
    const [cx, cz] = cornerMap[cid], wx = mx + cx, wz = mz + cz;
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
  const dirX = trailerProfile?.dirX ?? -1;
  const trailerTailDownPitchDeg = +(dirX * trAng.pitchDeg).toFixed(3);
  const hazardActive = kingpinSheared || (lockedCount > 0 && (trailerMinY > 0.03 || addedHookLoadT > 0.5));
  return {
    trailerMinY, tractorMinY,
    tractorRearAxleY: +Math.max(0, tractorTf.position.y + rearW.y).toFixed(4),
    tractorFrontAxleY: +Math.max(0, tractorTf.position.y + frontW.y).toFixed(4),
    trailerPitchDeg: trAng.pitchDeg, tractorPitchDeg: tcAng.pitchDeg,
    trailerTailDownPitchDeg,
    kingpinPitchDeg, kingpinRollDeg, kingpinSeparationM,
    kingpinSheared: Boolean(kingpinSheared), kingpinStressPct: +Math.min(100, Math.max(0, kingpinStressPct)).toFixed(1),
    addedHookLoadT: +Math.max(0, addedHookLoadT).toFixed(3),
    hazardActive,
    hazardCode: kingpinSheared ? HAZARD_CODE_KINGPIN_SHEARED : (hazardActive ? HAZARD_CODE_LOCKED_LIFT : null)
  };
}
