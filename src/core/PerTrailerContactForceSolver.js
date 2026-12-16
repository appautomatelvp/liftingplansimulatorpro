// @purpose: Bộ giải lực tiếp xúc 4 góc gù & quản lý hệ treo 3-DOF độc lập tuyệt đối cho từng rơ-moóc Xe A / Xe B chuẩn SI (0 DOM/Three.js)
import {
  createTrailerSuspensionState,
  setTrailerSuspensionLoad,
  stepTrailerSuspension
} from './TrailerSuspensionPhysics.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const G_STD = 9.81;

/** Computes 4 bottom corner world positions (FL, FR, RL, RR) of a cargo box. */
export function computeCargoBottomCorners({
  cargoX = 0, cargoZ = 0, cargoBottomY = 0,
  cargoL = 6.058, cargoW = 2.438, cargoYawRad = 0
} = {}) {
  const hx = Math.max(0.5, Number(cargoL) || 6.058) * 0.5;
  const hz = Math.max(0.5, Number(cargoW) || 2.438) * 0.5;
  const c = Math.cos(Number(cargoYawRad) || 0);
  const s = Math.sin(Number(cargoYawRad) || 0);
  const local = [
    { id: 'FL', lx: hx, lz: -hz },
    { id: 'FR', lx: hx, lz: hz },
    { id: 'RL', lx: -hx, lz: -hz },
    { id: 'RR', lx: -hx, lz: hz }
  ];
  return local.map((p) => ({
    id: p.id,
    x: cargoX + p.lx * c - p.lz * s,
    y: cargoBottomY,
    z: cargoZ + p.lx * s + p.lz * c
  }));
}

/**
 * Evaluates 4-corner Spatial Gate & contact force for ONE individual trailer (`slotId`).
 * Guarantees 0.000 N force whenever all 4 bottom corners lie outside this trailer's footprint.
 */
export function evaluatePerTrailerContact({
  trailer = {},
  cargo = {},
  gravity = G_STD
} = {}) {
  const trX = Number(trailer.centerX) || 0;
  const trZ = Number(trailer.centerZ) || 0;
  const trL = Math.max(4.0, Number(trailer.lengthM) || 12.2);
  const trW = Math.max(2.0, Number(trailer.widthM) || 2.438);
  const margin = Number(trailer.spatialMarginM) || 0.18;
  const baseSupportY = Number(trailer.baseSupportY ?? trailer.supportTopY) || 1.45;
  const liveSupportY = baseSupportY + (Number(trailer.heaveY) || 0);

  const fp = trailer.deckFootprint || {
    minX: trX - trL * 0.5, maxX: trX + trL * 0.5,
    minZ: trZ - trW * 0.5, maxZ: trZ + trW * 0.5
  };

  const corners = computeCargoBottomCorners(cargo);
  const inside = corners.filter((c) => (
    c.x >= fp.minX - margin && c.x <= fp.maxX + margin
    && c.z >= fp.minZ - margin && c.z <= fp.maxZ + margin
  ));
  if (inside.length === 0) {
    return {
      inFootprint: false, contactMode: 'none', normalForceN: 0,
      effectiveLoadT: 0, leverX: 0, leverZ: 0, grazedCorners: 0, supportTopY: liveSupportY
    };
  }

  const massT = Math.max(0, Number(cargo.massT) || 0);
  const hoistFrac = clamp(Number(cargo.hoistTensionFrac) || 0, 0, 1);
  const cargoBottomY = Number(cargo.cargoBottomY) || 0;
  const gapY = cargoBottomY - liveSupportY;
  const dx = (Number(cargo.cargoX) || 0) - trX;
  const dz = (Number(cargo.cargoZ) || 0) - trZ;
  const horizErr = Math.hypot(dx, dz);

  // Too high above trailer deck / twistlocks -> 0 contact force
  if (gapY > 0.14 || massT <= 0.001) {
    return {
      inFootprint: true, contactMode: 'airborne', normalForceN: 0,
      effectiveLoadT: 0, leverX: 0, leverZ: 0, grazedCorners: 0, supportTopY: liveSupportY
    };
  }

  // Localized Twistlock Graze only while descending/crane-supported or partially overhanging;
  // once dead-weight seated flush (gapY <= 15mm, hoistFrac <= 8%, all 4 corners on deck), Newton's 3rd law transfers 100% weight.
  const isMisaligned = Math.abs(dx) > 0.04 || Math.abs(dz) > 0.04 || horizErr > 0.045;
  if (isMisaligned && gapY <= 0.12 && (gapY > 0.015 || hoistFrac > 0.08 || inside.length < 4)) {
    const grazePen = clamp((0.12 - Math.max(-0.02, gapY)) / 0.12, 0.15, 1.0);
    const grazeFrac = clamp(0.15 + 0.20 * grazePen, 0.15, 0.35) * (1 - hoistFrac * 0.5);
    const effectiveLoadT = massT * grazeFrac;
    const cornerSignX = Math.abs(dx) > 0.01 ? Math.sign(dx) : 1;
    const cornerSignZ = Math.abs(dz) > 0.01 ? Math.sign(dz) : 1;
    const leverX = cornerSignX * Math.min(trL * 0.45, Math.max(1.8, (Number(cargo.cargoL) || 6.058) * 0.48));
    const leverZ = cornerSignZ * Math.min(trW * 0.48, Math.max(0.85, (Number(cargo.cargoW) || 2.438) * 0.46));
    return {
      inFootprint: true, contactMode: 'graze',
      normalForceN: effectiveLoadT * 1000 * gravity,
      effectiveLoadT, leverX, leverZ,
      grazedCorners: Math.abs(dx) > 0.04 && Math.abs(dz) > 0.04 ? 1 : 2,
      supportTopY: liveSupportY
    };
  }

  // Full 4-corner seat or progressive unload as crane takes up tension
  if (gapY <= 0.055) {
    const seatFrac = clamp(1 - Math.max(0, gapY) / 0.055, 0, 1);
    const loadFrac = seatFrac * (1 - hoistFrac);
    const effectiveLoadT = massT * loadFrac;
    const leverX = (Number(cargo.cogOffsetXM) || 0) + dx;
    const leverZ = (Number(cargo.cogOffsetZM) || 0) + dz;
    return {
      inFootprint: true, contactMode: loadFrac > 0.01 ? 'full_seat' : 'unloaded',
      normalForceN: effectiveLoadT * 1000 * gravity,
      effectiveLoadT, leverX, leverZ, grazedCorners: 0, supportTopY: liveSupportY
    };
  }

  return {
    inFootprint: true, contactMode: 'hover', normalForceN: 0,
    effectiveLoadT: 0, leverX: 0, leverZ: 0, grazedCorners: 0, supportTopY: liveSupportY
  };
}

/**
 * Isolated Dual/Multi-Trailer 3-DOF Suspension Bank:
 * Each slot (`'A'`, `'B'`, ...) owns its own independent state. Zero shared global load signal.
 */
export function createDualTrailerSuspensionBank(trailerSpecs = []) {
  const slots = new Map();
  for (const spec of trailerSpecs) {
    if (!spec?.slotId) continue;
    const state = createTrailerSuspensionState({
      initialLoadT: Number(spec.initialLoadT) || 0,
      trailerLengthM: Number(spec.lengthM) || 12.2,
      trailerWidthM: Number(spec.widthM) || 2.438,
      datum: 'unloaded'
    });
    slots.set(spec.slotId, { spec: { ...spec }, state, lastContact: null, contactLatched: false });
  }

  const stepAll = ({ cargo = null, dt = 1 / 60 } = {}) => {
    const out = {};
    for (const [slotId, entry] of slots.entries()) {
      if (cargo) {
        const contact = evaluatePerTrailerContact({
          trailer: { ...entry.spec, heaveY: entry.state.heaveY },
          cargo
        });
        entry.lastContact = contact;
        const touching = contact.contactMode === 'full_seat' || contact.contactMode === 'graze';
        const impactVy = (!entry.contactLatched && contact.contactMode === 'full_seat' && contact.effectiveLoadT > 2)
          ? clamp(Number(cargo.velY) || -0.18, -0.28, -0.06)
          : 0;
        entry.contactLatched = touching ? true : ((contact.contactMode === 'airborne' || contact.contactMode === 'none') ? false : entry.contactLatched);
        setTrailerSuspensionLoad(entry.state, contact.effectiveLoadT, {
          leverX: contact.leverX,
          leverZ: contact.leverZ,
          impactVyMps: impactVy
        });
      }
      const res = stepTrailerSuspension(entry.state, dt);
      out[slotId] = {
        ...res,
        contactMode: entry.lastContact?.contactMode || 'idle',
        normalForceN: entry.lastContact?.normalForceN || 0,
        supportTopY: (Number(entry.spec.baseSupportY) || 1.45) + res.heaveY
      };
    }
    return out;
  };

  const notifyDirectLoad = (slotId, loadT, opts = {}) => {
    const entry = slots.get(slotId);
    if (!entry) return null;
    return setTrailerSuspensionLoad(entry.state, loadT, opts);
  };

  const notifyTwistlockGraze = (slotId, grazeLoadT, leverX = 2.6, leverZ = 1.0) => {
    const entry = slots.get(slotId);
    if (!entry) return null;
    return setTrailerSuspensionLoad(entry.state, grazeLoadT, { leverX, leverZ, impactVyMps: -0.08 });
  };

  const getSlotState = (slotId) => slots.get(slotId)?.state || null;

  return { slots, stepAll, notifyDirectLoad, notifyTwistlockGraze, getSlotState };
}

/**
 * N-Body Rapier3D Contact Pair Trailer Load Resolver (v7.0):
 * Aggregates real downward contact forces & lever arms from ANY body pressing or impacting
 * onto ANY trailer deck (`trailerBodyId`), driving independent 3-DOF Heave + Pitch + Roll.
 */
export function solveTrailerContactFromRapierPairs({
  trailerBodyId,
  trailerSpec = {},
  contactPairs = [],
  gravity = G_STD
} = {}) {
  const cx = Number(trailerSpec.centerX) || 0;
  const cz = Number(trailerSpec.centerZ) || 0;
  let totalNormalN = 0;
  let weightedX = 0;
  let weightedZ = 0;
  let maxImpactVy = 0;
  let contactCount = 0;

  for (let i = 0; i < contactPairs.length; i++) {
    const p = contactPairs[i];
    if (!p) continue;
    if (trailerBodyId && p.bodyA !== trailerBodyId && p.bodyB !== trailerBodyId) continue;
    const fN = Math.max(0, Number(p.normalForceN) || 0);
    if (fN <= 1) continue;
    const px = Number(p.worldPoint?.x ?? cx);
    const pz = Number(p.worldPoint?.z ?? cz);
    totalNormalN += fN;
    weightedX += (px - cx) * fN;
    weightedZ += (pz - cz) * fN;
    const spd = Math.max(0, Number(p.closingSpeedMps) || 0);
    if (spd > maxImpactVy) maxImpactVy = spd;
    contactCount++;
  }

  if (totalNormalN <= 1) {
    return { contactCount: 0, normalForceN: 0, effectiveLoadT: 0, leverX: 0, leverZ: 0, impactVyMps: 0 };
  }
  return {
    contactCount,
    normalForceN: totalNormalN,
    effectiveLoadT: totalNormalN / (1000 * gravity),
    leverX: weightedX / totalNormalN,
    leverZ: weightedZ / totalNormalN,
    impactVyMps: maxImpactVy > 0.08 ? -maxImpactVy : 0
  };
}
