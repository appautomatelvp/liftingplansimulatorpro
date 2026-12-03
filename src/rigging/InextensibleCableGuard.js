// @purpose: Bộ bảo vệ chiều dài bất biến cho cáp/xích (cấm giãn như dây thun: tính lực dọc trục thật theo độ giãn và kích hoạt đứt quá tải MBL khi bị kéo giằng vượt giới hạn đàn hồi)

const FRACTURE_STRAIN_BY_MATERIAL = Object.freeze({
  chain: 0.075,
  wire: 0.085,
  grommet: 0.085,
  web: 0.14,
  round_sling: 0.14
});

const STRAIN_DEADBAND = 0.025;

export function getMaterialFractureStrain(material = 'wire') {
  const key = String(material || 'wire').toLowerCase();
  return FRACTURE_STRAIN_BY_MATERIAL[key] || FRACTURE_STRAIN_BY_MATERIAL.wire;
}

/**
 * Computes true axial elastic tension (N) when an intact steel/chain/webbing sling
 * is stretched past its physical rest length `L0`.
 * Prevents a cable from reading 0% SWL while stretched far past L0 (e.g. cargo on floor + rising hook).
 */
export function computeAxialOverstretchTensionN({
  dist = 0,
  restLengthM = 1,
  mblN = 350000,
  material = 'wire'
} = {}) {
  const L0 = Math.max(0.08, Number(restLengthM) || 1);
  const ext = Math.max(0, (Number(dist) || 0) - L0);
  const strain = ext / L0;
  if (strain <= STRAIN_DEADBAND) return 0;

  const fractureStrain = getMaterialFractureStrain(material);
  const safeMbl = Math.max(1000, Number(mblN) || 350000);
  const norm = (strain - STRAIN_DEADBAND) / Math.max(0.005, fractureStrain - STRAIN_DEADBAND);
  return Math.min(safeMbl * 3.0, Math.max(0, norm * safeMbl));
}

/**
 * Returns true when an intact cable has been pulled past its physical fracture elongation
 * for enough consecutive substeps to prove genuine mechanical overstretch (not 1-frame solver jitter).
 */
export function shouldForceOverstretchSnap({
  dist = 0,
  restLengthM = 1,
  tensionN = 0,
  mblN = 350000,
  material = 'wire',
  overstretchSubsteps = 0
} = {}) {
  const L0 = Math.max(0.08, Number(restLengthM) || 1);
  const strain = Math.max(0, ((Number(dist) || 0) - L0) / L0);
  const fractureStrain = getMaterialFractureStrain(material);
  const hardSnapStrain = Math.max(0.14, fractureStrain * 1.65);

  if (strain >= hardSnapStrain && overstretchSubsteps >= 10) return true;
  if (strain >= fractureStrain && tensionN >= mblN && overstretchSubsteps >= 12) return true;
  return false;
}

/**
 * Applies equal-and-opposite restoring impulses to dynamic bodies when a RopeJoint
 * drifts past `L0 * 1.012`, keeping inextensible steel slings tight without rubber-band drift.
 */
export function applyOverstretchRestoringImpulse({ bridge, link, dt = 1 / 360 } = {}) {
  if (!bridge?.ready || !link || link.broken || !link.active) return false;
  const L0 = Math.max(0.08, link.restLengthM || 1);
  const ext = (link.currentDistM || 0) - L0 * 1.012;
  if (ext <= 0 || !link.dirAB) return false;

  const metaA = bridge.bodyMeta?.get(link.bodyA);
  const metaB = bridge.bodyMeta?.get(link.bodyB);
  const dynA = metaA?.type === 'dynamic' && metaA.massKg > 0;
  const dynB = metaB?.type === 'dynamic' && metaB.massKg > 0;
  if (!dynA && !dynB) return false;

  const effMass = dynA && dynB
    ? (metaA.massKg * metaB.massKg) / (metaA.massKg + metaB.massKg)
    : (dynA ? metaA.massKg : metaB.massKg);
  const corrSpeed = Math.min(4.5, (ext / Math.max(1 / 360, dt)) * 0.25);
  const impMag = Math.min(effMass * 3.5, effMass * corrSpeed);
  if (impMag < 1) return false;

  const dx = link.dirAB.x, dy = link.dirAB.y, dz = link.dirAB.z;
  if (dynA && link.worldA) {
    bridge.backend.applyImpulseAtPoint(link.bodyA, { x: dx * impMag, y: dy * impMag, z: dz * impMag }, link.worldA);
  }
  if (dynB && link.worldB) {
    bridge.backend.applyImpulseAtPoint(link.bodyB, { x: -dx * impMag, y: -dy * impMag, z: -dz * impMag }, link.worldB);
  }
  return true;
}
