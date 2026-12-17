// @purpose: Bộ giải hình học Khung hình Bao Quát Toàn Cảnh (FOV 40-48°, bao trọn 100% 8 đỉnh tổ hợp từ sàn tới đỉnh móc) & Trung Cận Thoáng (FOV 32-40°, sàn cự ly >=4.2m, không dí <3.5m) thuần SI (0 DOM/Three.js)

export const MASTER_WIDE_SAFETY_MARGIN = 1.32;
export const MASTER_WIDE_FOV_RANGE = Object.freeze({ min: 40, max: 48, defaultFov: 44 });
export const TELEPHOTO_FOV_RANGE = Object.freeze({ min: 32, max: 40, defaultFov: 36 });
export const TELEPHOTO_MIN_SURFACE_CLEARANCE_M = 3.6;
export const MEDIUM_CLOSE_MIN_DISTANCE_M = 4.2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dot3 = (ax, ay, az, bx, by, bz) => ax * bx + ay * by + az * bz;

function buildCameraBasis(pos, target) {
  let fx = target.x - pos.x, fy = target.y - pos.y, fz = target.z - pos.z;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  fx /= fLen; fy /= fLen; fz /= fLen;
  let rx = -fz, ry = 0, rz = fx;
  const rLen = Math.hypot(rx, rz);
  if (rLen < 1e-5) { rx = 1; rz = 0; } else { rx /= rLen; rz /= rLen; }
  return { fx, fy, fz, rx, ry, rz, ux: ry * fz - rz * fy, uy: rz * fx - rx * fz, uz: rx * fy - ry * fx };
}

/** Computes Combined Full-Assembly AABB + 8 corners from Floor Y=0 to Hook/Headblock Top + Active Fleet A/B + Transfer Corridor. */
export function computeCombinedEnvelope({ state = null, phy = null, layout = null, includeTransferArc = false } = {}) {
  const hasTransport = Boolean(state?.transportMode && state.transportMode !== 'none');
  const isDualRig = state?.transportMode === 'trailer_to_trailer';
  const isSts = state?.beamType === 'container_spreader';
  const isOhf = Boolean(state?.stsAttachMode === 'ohf' || state?.stsFleetFamily === 'ohf');

  const cargoL = Math.max(1.8, Number(state?.L) || 6.058, Number(state?.oogCargoL) || 0);
  const cargoW = Math.max(1.2, Number(state?.W) || 2.438, Number(state?.oogCargoW) || 0);
  const cargoH = Math.max(1.0, Number(state?.H) || 2.591) + Math.max(0, Number(state?.oogOh) || 0);
  const beamL = Math.max(0, Number(state?.beamL) || 0, Number(state?.gear?.beam?.lengthM) || 0, isSts ? Math.max(6.2, cargoL) : 0);
  const beamW = Math.max(0, Number(state?.gear?.beam?.widthM) || 0, isSts ? 2.6 : 0);

  const supportY = hasTransport ? (Number(state?.transportSupportY) || 1.48) : 0;
  const cX = Number(phy?.cargoPos?.x) || 0, cY = Number(phy?.cargoPos?.y) || (supportY + cargoH * 0.5), cZ = Number(phy?.cargoPos?.z) || 0;
  const hX = Number(phy?.hookPos?.x ?? cX), hZ = Number(phy?.hookPos?.z ?? cZ);
  const hY = Math.max(cY + cargoH * 0.5 + (isSts ? (isOhf ? 5.6 : 3.6) : 3.2), Number(phy?.hookPos?.y) || (cY + 5.8));

  const halfX = Math.max(cargoL, beamL) * 0.5 + 0.35, halfZ = Math.max(cargoW, beamW) * 0.5 + 0.35;
  let minX = Math.min(cX - halfX, hX - Math.max(1.2, beamL * 0.5));
  let maxX = Math.max(cX + halfX, hX + Math.max(1.2, beamL * 0.5));
  let minY = 0;
  let maxY = Math.max(cY + cargoH * 0.5 + 0.4, hY + (isSts ? 1.55 : 0.95));
  let minZ = Math.min(cZ - halfZ, hZ - Math.max(1.2, beamW * 0.5));
  let maxZ = Math.max(cZ + halfZ, hZ + Math.max(1.2, beamW * 0.5));

  if (hasTransport) {
    const rigs = Array.isArray(layout?.rigs) && layout.rigs.length ? layout.rigs : null;
    if (rigs) {
      for (let i = 0; i < rigs.length; i++) {
        const r = rigs[i], rx = Number(r?.transform?.rigPos?.[0]) || 0, rz = Number(r?.transform?.rigPos?.[2]) || 0;
        const trL = Math.max(7.2, Number(r?.trailer?.dimsM?.L) || 12.6), tcL = Math.max(5.5, Number(r?.tractor?.dimsM?.L) || 6.8);
        const trW = Math.max(2.55, Number(r?.trailer?.dimsM?.W) || 2.6);
        const frontSign = Math.sin(Number(r?.transform?.rigYawRad ?? -Math.PI * 0.5)) < 0 ? -1 : 1;
        const rearExt = trL * 0.5 + 0.45, frontExt = trL * 0.5 + tcL + 0.65;
        minX = Math.min(minX, rx + (frontSign < 0 ? -frontExt : -rearExt));
        maxX = Math.max(maxX, rx + (frontSign < 0 ? rearExt : frontExt));
        minZ = Math.min(minZ, rz - trW * 0.5 - 0.35); maxZ = Math.max(maxZ, rz + trW * 0.5 + 0.35);
        maxY = Math.max(maxY, 3.85);
      }
    } else {
      minX = Math.min(minX, -13.2); maxX = Math.max(maxX, 7.2);
      minZ = Math.min(minZ, -1.7); maxZ = Math.max(maxZ, isDualRig ? 7.6 : 1.7);
      maxY = Math.max(maxY, 3.85);
    }
  }

  if (includeTransferArc) {
    maxY = Math.max(maxY, supportY + cargoH + 5.2);
    if (layout?.dropTarget) {
      minX = Math.min(minX, Number(layout.dropTarget.x) - halfX); maxX = Math.max(maxX, Number(layout.dropTarget.x) + halfX);
      minZ = Math.min(minZ, Number(layout.dropTarget.z) - halfZ); maxZ = Math.max(maxZ, Number(layout.dropTarget.z) + halfZ);
    }
  }

  const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
  const hx = (maxX - minX) * 0.5, hy = (maxY - minY) * 0.5, hz = (maxZ - minZ) * 0.5;
  const boxCorners = [
    { x: minX, y: minY, z: minZ }, { x: maxX, y: minY, z: minZ }, { x: minX, y: maxY, z: minZ }, { x: maxX, y: maxY, z: minZ },
    { x: minX, y: minY, z: maxZ }, { x: maxX, y: minY, z: maxZ }, { x: minX, y: maxY, z: maxZ }, { x: maxX, y: maxY, z: maxZ }
  ];
  return {
    min: { x: +minX.toFixed(3), y: +minY.toFixed(3), z: +minZ.toFixed(3) },
    max: { x: +maxX.toFixed(3), y: +maxY.toFixed(3), z: +maxZ.toFixed(3) },
    center: { x: +cx.toFixed(3), y: +cy.toFixed(3), z: +cz.toFixed(3) },
    halfExtents: { x: +hx.toFixed(3), y: +hy.toFixed(3), z: +hz.toFixed(3) },
    boundingRadius: +Math.max(2.2, Math.hypot(hx, hy, hz)).toFixed(3),
    boxCorners, hasTransport, isDualRig
  };
}

/** Projects 8 world corners through a PerspectiveCamera (pos, target, fovDeg, aspect) into NDC [-1..1]. */
export function projectBoxCornersToNdc({ corners = [], position, target, fovDeg = 40, aspect = 16 / 9 } = {}) {
  const b = buildCameraBasis(position, target);
  const tanHalfV = Math.tan(clamp(fovDeg, 10, 120) * (Math.PI / 360));
  const tanHalfH = tanHalfV * clamp(aspect, 0.5, 3.0);
  let maxAbsX = 0, maxAbsY = 0, minDepth = Infinity;
  const projected = [];
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i], dx = c.x - position.x, dy = c.y - position.y, dz = c.z - position.z;
    const depth = dot3(dx, dy, dz, b.fx, b.fy, b.fz);
    minDepth = Math.min(minDepth, depth);
    const safeD = Math.max(0.05, depth);
    const ndcX = dot3(dx, dy, dz, b.rx, b.ry, b.rz) / (safeD * tanHalfH);
    const ndcY = dot3(dx, dy, dz, b.ux, b.uy, b.uz) / (safeD * tanHalfV);
    maxAbsX = Math.max(maxAbsX, Math.abs(ndcX)); maxAbsY = Math.max(maxAbsY, Math.abs(ndcY));
    projected.push({ x: +ndcX.toFixed(4), y: +ndcY.toFixed(4), depth: +depth.toFixed(3) });
  }
  return { projected, maxAbsX: +maxAbsX.toFixed(4), maxAbsY: +maxAbsY.toFixed(4), minDepth: +minDepth.toFixed(3), allInside92: minDepth > 0.25 && maxAbsX <= 0.92 && maxAbsY <= 0.92 };
}

/** Solves Master Wide camera pose guaranteeing ALL 8 Combined Envelope corners project inside NDC [-0.88, +0.88]. */
export function solveMasterWidePose({
  envelope, yawRad = 0.65, pitchRad = 0.24, fovDeg = MASTER_WIDE_FOV_RANGE.defaultFov,
  aspect = 16 / 9, safetyMargin = MASTER_WIDE_SAFETY_MARGIN, hudBottomPadFrac = 0.10
} = {}) {
  const env = envelope || computeCombinedEnvelope();
  const fov = clamp(Number(fovDeg) || MASTER_WIDE_FOV_RANGE.defaultFov, MASTER_WIDE_FOV_RANGE.min, MASTER_WIDE_FOV_RANGE.max);
  const asp = clamp(Number(aspect) || (16 / 9), 0.75, 2.5);
  const pitch = clamp(Number(pitchRad) || 0.24, 0.14, 0.62);
  const margin = Math.max(1.15, Number(safetyMargin) || MASTER_WIDE_SAFETY_MARGIN);
  const tanHalfV = Math.tan(fov * (Math.PI / 360)), tanHalfH = tanHalfV * asp;

  const target = {
    x: env.center.x,
    y: Math.max(1.2, env.center.y - env.halfExtents.y * clamp(hudBottomPadFrac, 0, 0.20) * 0.45),
    z: env.center.z
  };
  const dirX = Math.sin(yawRad) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = Math.cos(yawRad) * Math.cos(pitch);
  const basis = buildCameraBasis({ x: target.x + dirX, y: target.y + dirY, z: target.z + dirZ }, target);

  let reqDist = env.boundingRadius * 1.65;
  const maxNdc = 1 / margin;
  for (let i = 0; i < env.boxCorners.length; i++) {
    const c = env.boxCorners[i], vx = c.x - target.x, vy = c.y - target.y, vz = c.z - target.z;
    const xProj = Math.abs(dot3(vx, vy, vz, basis.rx, basis.ry, basis.rz));
    const yProj = Math.abs(dot3(vx, vy, vz, basis.ux, basis.uy, basis.uz));
    const zCam = dot3(vx, vy, vz, dirX, dirY, dirZ);
    reqDist = Math.max(reqDist, (xProj / (tanHalfH * maxNdc)) + zCam, (yProj / (tanHalfV * maxNdc)) + zCam);
  }
  const dist = +Math.max(10.5, reqDist + env.boundingRadius * 0.08).toFixed(3);
  const position = { x: +(target.x + dirX * dist).toFixed(3), y: +Math.max(1.85, target.y + dirY * dist).toFixed(3), z: +(target.z + dirZ * dist).toFixed(3) };
  return { mode: 'MASTER_WIDE', position, target, dist, fovDeg: fov, yawRad, pitchRad: pitch };
}

/** Solves Medium-Close Insert camera pose (FOV 32°-40°): spacious >= 4.2m (NEVER < 3.5m), outside Envelope >= 3.6m. */
export function solveTelephotoInsertPose({
  envelope, focusPoint, yawRad = 0.65, pitchRad = 0.18,
  fovDeg = TELEPHOTO_FOV_RANGE.defaultFov, targetSpanM = 2.6, minSurfaceClearanceM = TELEPHOTO_MIN_SURFACE_CLEARANCE_M
} = {}) {
  const env = envelope || computeCombinedEnvelope();
  const fov = clamp(Number(fovDeg) || TELEPHOTO_FOV_RANGE.defaultFov, TELEPHOTO_FOV_RANGE.min, TELEPHOTO_FOV_RANGE.max);
  const pitch = clamp(Number(pitchRad) || 0.18, 0.08, 0.42);
  const target = { x: Number(focusPoint?.x ?? env.center.x), y: Math.max(0.65, Number(focusPoint?.y ?? env.center.y)), z: Number(focusPoint?.z ?? env.center.z) };
  const dirX = Math.sin(yawRad) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = Math.cos(yawRad) * Math.cos(pitch);
  const idealTeleDist = (Math.max(1.4, Number(targetSpanM) || 2.6) * 1.55) / (2 * Math.tan(fov * (Math.PI / 360)));

  const clearance = Math.max(TELEPHOTO_MIN_SURFACE_CLEARANCE_M, Number(minSurfaceClearanceM) || TELEPHOTO_MIN_SURFACE_CLEARANCE_M);
  const exits = [];
  if (Math.abs(dirX) > 0.05) { const t = ((dirX > 0 ? env.max.x + clearance : env.min.x - clearance) - target.x) / dirX; if (t > 0) exits.push(t); }
  if (Math.abs(dirZ) > 0.05) { const t = ((dirZ > 0 ? env.max.z + clearance : env.min.z - clearance) - target.z) / dirZ; if (t > 0) exits.push(t); }
  const dist = +Math.max(idealTeleDist, exits.length ? Math.min(...exits) : (env.boundingRadius + clearance), MEDIUM_CLOSE_MIN_DISTANCE_M).toFixed(3);
  const position = { x: +(target.x + dirX * dist).toFixed(3), y: +Math.max(1.25, target.y + dirY * dist).toFixed(3), z: +(target.z + dirZ * dist).toFixed(3) };
  const ox = Math.max(0, env.min.x - position.x, position.x - env.max.x);
  const oy = Math.max(0, env.min.y - position.y, position.y - env.max.y);
  const oz = Math.max(0, env.min.z - position.z, position.z - env.max.z);
  return { mode: 'TELEPHOTO_INSERT', position, target, dist, fovDeg: fov, yawRad, pitchRad: pitch, surfaceClearanceM: +Math.hypot(ox, oy, oz).toFixed(3) };
}
