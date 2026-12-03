// @purpose: Vật lý lăn thật trên mặt dốc 0-5° cho kiện trụ tròn (ống thép, cuộn thép, bồn áp lực) và đỡ/nghiêng bập bênh/lún đà kê gỗ trên nền đất yếu
import * as THREE from 'three';

const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _v = new THREE.Vector3();

const CYLINDER_PATTERN = /pipe|coil|cylind|tank|vessel|drum|reel|spool|tube|log/i;

export function isCylindricalCargoType(cargoType) {
  return CYLINDER_PATTERN.test(String(cargoType || ''));
}

/**
 * Computes exact surface elevation of the sloped concrete pad (matching JobsiteSiteVisuals.js 1:1)
 * at world point (wx, wz).
 */
export function sampleSlopedPadSurfaceY(wx, wz, dunnageGroup, state = {}) {
  const profile = dunnageGroup?.userData?.siteProfile;
  const slopeDeg = Number(state?.groundSlopeDeg) || 0;
  const slopeRad = profile ? (Number(profile.slopeRad) || 0) : (slopeDeg * Math.PI) / 180;
  if (Math.abs(slopeRad) < 1e-4) return 0;

  const yaw = Number(dunnageGroup?.rotation?.y) || 0;
  const ox = Number(dunnageGroup?.position?.x) || 0;
  const oy = Number(dunnageGroup?.position?.y) || 0;
  const oz = Number(dunnageGroup?.position?.z) || 0;
  const baseLiftY = Number(profile?.slopeLiftY) || Math.abs(Math.sin(slopeRad)) * ((Number(state?.L) || 6) * 0.5 + 1.6);
  const baseTopY = Number(profile?.baseTopY) || 0.004;

  // Transform world delta into dunnage local X (slope runs downward along +X for rotation.z = -slopeRad)
  const dx = wx - ox, dz = wz - oz;
  const cosY = Math.cos(-yaw), sinY = Math.sin(-yaw);
  const locX = dx * cosY - dz * sinY;
  return Math.max(0, oy + baseLiftY + baseTopY - locX * Math.tan(slopeRad));
}

/**
 * Drives genuine Newtonian rolling physics for cylindrical cargos (Steel Pipe / Coil / Tank)
 * resting on a sloped ramp (>= 0.5 deg) whenever no taut sling restrains them:
 *   a_roll = g * (sin(theta) - mu_r * cos(theta)) / (1 + k_inertia)
 *   omega  = v_roll / R
 * Eliminates the "dead flat 0.0 deg box on a 5 deg slope" defect!
 */
export function stepCylindricalSlopeRolling({ bridge, coupler, state, phy, dunnageGroup, dt = 1 / 60 } = {}) {
  if (!bridge?.ready || !bridge.bodyIds?.has('cargo') || !state) return { rolling: false, speedMps: 0 };
  if (!isCylindricalCargoType(state.cargoType)) return { rolling: false, speedMps: 0 };

  const slopeDeg = Number(state.groundSlopeDeg) || 0;
  const profile = dunnageGroup?.userData?.siteProfile;
  const slopeRad = profile ? (Number(profile.slopeRad) || 0) : (slopeDeg * Math.PI) / 180;
  if (Math.abs(slopeRad) < 0.008) return { rolling: false, speedMps: 0 };

  // Only roll freely when no intact taut lower cable is actively suspending the cylinder
  const activeLinks = coupler?.getActiveLinks?.() || [];
  const heldByTautLeg = activeLinks.some((l) => l.bodyB === 'cargo' && !l.broken && !l.slack && l.tensionT > 0.25);
  if (heldByTautLeg) return { rolling: false, speedMps: 0 };

  const tf = bridge.getTransform('cargo');
  const radius = Math.max(0.25, Math.min(Number(state.W) || 1.6, Number(state.H) || 1.6) * 0.5);
  const padY = sampleSlopedPadSurfaceY(tf.position.x, tf.position.z, dunnageGroup, state);
  const bottomGap = (tf.position.y - radius) - padY;
  if (bottomGap > 0.14) return { rolling: false, speedMps: 0 };

  // Hollow pipe k = 0.72, solid coil k = 0.50; rolling resistance mu_r = 0.012
  const isHollow = /pipe|tube|vessel|tank/i.test(String(state.cargoType || ''));
  const kInertia = isHollow ? 0.72 : 0.50;
  const muR = 0.012;
  const sinT = Math.sin(Math.abs(slopeRad));
  const cosT = Math.cos(Math.abs(slopeRad));
  if (sinT <= muR * cosT) return { rolling: false, speedMps: 0 };

  const aRoll = (9.81 * (sinT - muR * cosT)) / (1 + kInertia);
  const yaw = Number(dunnageGroup?.rotation?.y) || 0;
  const dirSign = slopeRad >= 0 ? 1 : -1;
  // Downhill unit vector along rotated +X
  const dx = Math.cos(yaw) * dirSign;
  const dz = -Math.sin(yaw) * dirSign;
  const stepDt = Math.min(0.05, Math.max(1 / 240, dt));

  const curVx = tf.linvel?.x || 0;
  const curVz = tf.linvel?.z || 0;
  const nextVx = THREE.MathUtils.clamp(curVx + dx * aRoll * stepDt, -14, 14);
  const nextVz = THREE.MathUtils.clamp(curVz + dz * aRoll * stepDt, -14, 14);
  const speed = Math.hypot(nextVx, nextVz);

  // Ride flush on top of sloped surface (zero clipping into raised concrete end or hovering over low end!)
  const nextX = tf.position.x + nextVx * stepDt;
  const nextZ = tf.position.z + nextVz * stepDt;
  const nextPadY = sampleSlopedPadSurfaceY(nextX, nextZ, dunnageGroup, state);
  const targetY = nextPadY + radius + 0.005;

  bridge.backend.wakeUp?.('cargo');
  bridge.backend.setLinvel?.('cargo', { x: nextVx, y: Math.max(-0.5, (targetY - tf.position.y) * 6), z: nextVz }, true);
  // Angular velocity omega = v / R around horizontal roll axis perpendicular to downhill direction
  const omega = (speed / radius) * dirSign;
  bridge.backend.setAngvel?.('cargo', { x: -dz * omega, y: 0, z: -dx * omega }, true);
  if (tf.position.y < targetY - 0.01) {
    bridge.backend.setTranslation?.('cargo', { x: tf.position.x, y: targetY, z: tf.position.z }, true);
  }
  if (phy) phy._cylinderRolling = true;
  return { rolling: true, speedMps: +speed.toFixed(3), accelMps2: +aRoll.toFixed(3) };
}

/**
 * Evaluates dunnage timber contact & soft-soil settlement under heavy cargo drops or tilted landings.
 * Prevents timber beams from slicing cleanly through cargo walls and records timber/soil crush damage.
 */
export function evaluateDunnageContactAndCrush({ bridge, state, phy, dunnageGroup, impactMps = 0 } = {}) {
  const profile = dunnageGroup?.userData?.siteProfile;
  if (!bridge?.ready || !profile || !dunnageGroup?.visible || !Array.isArray(profile.beams) || !profile.beams.length) {
    return { onDunnage: false, crushed: false, settlementMm: 0 };
  }
  const cTf = bridge.getTransform('cargo');
  const L = Number(state?.L) || 6, W = Number(state?.W) || 2.4, H = Number(state?.H) || 2.4;
  const maxBeamTop = profile.beams.reduce((m, b) => Math.max(m, Number(b?.topY) || 0), 0) + (Number(profile.slopeLiftY) || 0);
  const cargoBottomApprox = cTf.position.y - H * 0.5;
  const onDunnage = cargoBottomApprox <= maxBeamTop + 0.08 && Math.abs(cTf.position.x) < L * 0.75 && Math.abs(cTf.position.z) < W * 0.75;
  if (!onDunnage) return { onDunnage: false, crushed: false, settlementMm: 0 };

  // Compute timber bearing stress (MPa) = Force / contactArea
  const massKg = Math.max(500, bridge.bodyMeta?.get('cargo')?.massKg || (Number(state?.weight) || 10) * 1000);
  const dynMult = 1 + Math.min(4, Math.max(0, impactMps) * 0.65);
  const loadN = massKg * 9.81 * dynMult;
  const totalAreaM2 = Math.max(0.2, profile.beams.reduce((sum, b) => sum + (Number(b?.halfW) || 0.12) * 2 * Math.min(W, (Number(b?.halfL) || 1.2) * 2), 0));
  const stressMpa = (loadN / totalAreaM2) / 1e6;
  const allowMpa = state?.dunnageMat === 'steel' ? 235 : 8.0; // Pine 8 MPa vs Steel 235 MPa
  const soilSf = Number(phy?.groundSafetyFactor) || 2.0;

  const crushed = stressMpa > allowMpa || (soilSf < 1.0 && impactMps > 0.8);
  const settlementMm = crushed
    ? Math.min(120, Math.round(Math.max((stressMpa - allowMpa) * 6, (1 - Math.min(1, soilSf)) * 60) + impactMps * 10))
    : 0;

  if (phy && crushed) {
    phy.dunnageCrushed = true;
    phy.dunnageSettlementMm = Math.max(phy.dunnageSettlementMm || 0, settlementMm);
  }
  return { onDunnage: true, crushed, stressMpa: +stressMpa.toFixed(2), settlementMm };
}
