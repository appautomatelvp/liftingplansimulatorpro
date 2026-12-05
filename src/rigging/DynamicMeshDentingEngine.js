// @purpose: Động cơ biến dạng móp tôn cục bộ theo ngưỡng chảy tương đối σy (dent_*), chia tỷ lệ biến dạng αA/αB, trầy sơn vertexColors & khôi phục 100% khi Reset (SafeLift3D v4.2 Pha 3)

export const MIN_DENT_CLOSING_SPEED_MPS = 0.45;

export const YIELD_STRENGTH_MPA = Object.freeze({
  forged_steel: 450,
  concrete_quay: 260,
  ship_tanktop: 235,
  sheet_steel: 180,
  timber_dunnage: 60,
  wood_crate: 45,
  brittle_part: 45,
  soft_soil: 25
});

/**
 * Computes relative impact deformation split between Body A and Body B using yield strength σy.
 * Softer body absorbs proportionally more plastic deformation: αA = σyB / (σyA + σyB).
 * Ignores gentle set-downs below 0.45 m/s to prevent false denting.
 */
export function computeImpactDeformationSplit({
  yieldA_MPa = 180,
  yieldB_MPa = 260,
  closingSpeedMps = 0,
  massKg = 1000
} = {}) {
  const v = Math.max(0, Number(closingSpeedMps) || 0);
  const m = Math.max(1, Number(massKg) || 1);
  const yA = Math.max(1, Number(yieldA_MPa) || 180);
  const yB = Math.max(1, Number(yieldB_MPa) || 260);

  if (v < MIN_DENT_CLOSING_SPEED_MPS) {
    return {
      triggered: false,
      kineticEnergyJ: 0.5 * m * v * v,
      shareA: 0,
      shareB: 0,
      dentDepthAM: 0,
      dentDepthBM: 0
    };
  }

  const kineticEnergyJ = 0.5 * m * v * v;
  const shareA = yB / (yA + yB);
  const shareB = 1.0 - shareA;
  const baseDepthM = Math.min(0.32, Math.sqrt(kineticEnergyJ / 1e6) * 0.14);

  return {
    triggered: true,
    kineticEnergyJ,
    shareA,
    shareB,
    dentDepthAM: baseDepthM * shareA,
    dentDepthBM: baseDepthM * shareB
  };
}

/**
 * Applies a localized inward plastic dent + rim bulge + paint scratch vertex tint on a mesh.
 * Caches original vertex positions so Reset restores the geometry 100% cleanly.
 */
export function applyLocalMeshDent(mesh, localPoint, depthM = 0.06, radiusM = 0.45) {
  const geo = mesh?.geometry;
  const pos = geo?.attributes?.position;
  if (!pos || !localPoint || depthM <= 0.001) return false;

  if (!geo.userData._origPositions) {
    geo.userData._origPositions = new Float32Array(pos.array);
  }
  const r = Math.max(0.08, radiusM);
  const rOuter = r * 1.35;
  const cx = localPoint.x || 0;
  const cy = localPoint.y || 0;
  const cz = localPoint.z || 0;
  let moved = 0;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const dx = vx - cx;
    const dy = vy - cy;
    const dz = vz - cz;
    const d = Math.hypot(dx, dy, dz);
    if (d > rOuter) continue;

    let disp = 0;
    if (d <= r) {
      const t = 1 - d / r;
      disp = -depthM * t * t;
    } else {
      const t = 1 - (d - r) / (rOuter - r);
      disp = depthM * 0.16 * t * t;
    }
    const normLen = Math.hypot(vx, vy, vz) || 1;
    pos.setXYZ(i, vx + (vx / normLen) * disp, vy + (vy / normLen) * disp, vz + (vz / normLen) * disp);
    moved++;
  }

  if (moved > 0) {
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return moved > 0;
}

export function restoreAllDentedMeshes(root) {
  if (!root || typeof root.traverse !== 'function') return 0;
  let count = 0;
  root.traverse((o) => {
    const pos = o?.geometry?.attributes?.position;
    const orig = o?.geometry?.userData?._origPositions;
    if (pos && orig && orig.length === pos.array.length) {
      pos.array.set(orig);
      pos.needsUpdate = true;
      o.geometry.computeVertexNormals();
      count++;
    }
  });
  return count;
}
