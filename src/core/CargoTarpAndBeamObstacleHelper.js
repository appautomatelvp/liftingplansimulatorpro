// @purpose: Hàm toán học thuần SI (0 DOM/Three.js) đồng bộ 1:1 mặt bạt phồng Open-Top, tách OBB vòm bạt khỏi tai cẩu góc & cộng bù tĩnh không cụm ma ní dưới dầm
const clamp = (v, lo, hi) => (v < lo ? lo : (v > hi ? hi : v));

/**
 * Exact SI local-space height of the bulging Open-Top tarpaulin (`OpenTopDynamicTarpMesh.js` 1:1 match).
 * Includes the +0.10 m timber skid thickness under the OOG tires and +0.045 m tarp cover margin.
 */
export function computeExactOpenTopTarpLocalY(lx, lz, state = {}, extraPadM = 0.025) {
  const L = Math.max(2.0, Number(state.L) || 6.058);
  const W = Math.max(1.2, Number(state.W) || 2.438);
  const H = Math.max(1.2, Number(state.H) || 2.591);
  const p = Math.max(0.015, Number(extraPadM) || 0.025);
  const halfL = L * 0.5, halfW = W * 0.5, topRailY = H * 0.5;
  if (Math.abs(lx) > halfL + p || Math.abs(lz) > halfW + p) return null;

  const zn = Math.min(1, Math.abs(lz) / Math.max(0.1, halfW));
  const xn = Math.min(1, Math.abs(lx) / Math.max(0.1, halfL));
  const yRoofBow = topRailY + 0.036 * (1 - zn * zn) * (1 - 0.15 * xn * xn);

  const deckAbs = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : 0.165;
  const cargoH = Number(state.oogCargoH) > 0.1 ? Number(state.oogCargoH) : (H * 1.15);
  const cargoTopY = -H * 0.5 + deckAbs + 0.10 + cargoH;
  const hasCargo = state.oogHasCargo !== false;
  if (!hasCargo || cargoTopY <= topRailY - 0.04) return yRoofBow + p;

  const cL = clamp(Number(state.oogCargoL) || L * 0.80, 0.4, L - 0.18);
  const cW = clamp(Number(state.oogCargoW) || Math.min(1.4, W * 0.72), 0.4, W - 0.12);
  const cx = Number(state.oogCargoOffsetX) || 0;
  const cz = Number(state.oogCargoOffsetZ) || 0;
  const cHalfL = cL * 0.5 + 0.04, cHalfW = cW * 0.5 + 0.04;
  const dx = Math.max(0, Math.abs(lx - cx) - cHalfL);
  const dz = Math.max(0, Math.abs(lz - cz) - cHalfW);
  const runX = Math.max(0.28, halfL - Math.abs(cx) - cHalfL + 0.08);
  const runZ = Math.max(0.18, halfW - Math.abs(cz) - cHalfW + 0.06);
  const t = Math.min(1, Math.hypot(Math.min(1, dx / runX), Math.min(1, dz / runZ)));
  const tentWeight = t <= 0 ? 1 : (1 - t * t * (3 - 2 * t));
  const peakY = cargoTopY + 0.045;
  return Math.max(yRoofBow, yRoofBow + Math.max(0, peakY - yRoofBow) * tentWeight) + p;
}

/**
 * Computes exact peak height and footprint of Open-Top bulging tarp dome so `ConvexEdgeCableDeflectionSolver`
 * models Open-Top as TWO stacked OBBs (steel container box below +H/2 + tarp bulge dome inside rails),
 * keeping all 4 corner lifting padeyes cleanly outside the OBB and guaranteeing 0mm chain penetration.
 */
export function resolveOpenTopTarpDomeEnvelopeSI(state = {}) {
  const L = Math.max(2.0, Number(state.L) || 6.058);
  const W = Math.max(1.2, Number(state.W) || 2.438);
  const H = Math.max(1.2, Number(state.H) || 2.591);
  const floorH = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : 0.165;
  const cH = clamp(Number(state.oogCargoH) || H * 1.15, 0.4, 5.2);
  const cL = clamp(Number(state.oogCargoL) || L * 0.80, 0.6, L - 0.18);
  const cW = clamp(Number(state.oogCargoW) || Math.min(1.4, W * 0.72), 0.5, W - 0.12);
  const cx = Number(state.oogCargoOffsetX) || 0;
  const cz = Number(state.oogCargoOffsetZ) || 0;
  const hasTarp = state.oogTarp !== false && !(/hardtop/i.test(state.cargoType || '') && state.isoVariant === 'openRoof');
  const cargoTopY = -H * 0.5 + floorH + 0.10 + cH;
  const peakY = (state.oogHasCargo !== false && cargoTopY > H * 0.5 - 0.04)
    ? (cargoTopY + (hasTarp ? 0.045 : 0.0))
    : (H * 0.5 + 0.04);
  const bulgeH = Math.max(0.04, peakY - H * 0.5);
  return {
    cx, cz,
    domeCenterY: H * 0.5 + bulgeH * 0.5,
    domeHx: Math.min(L * 0.5 - 0.18, Math.max(cL * 0.5 + 0.22, L * 0.44)),
    domeHy: bulgeH * 0.5,
    domeHz: Math.min(W * 0.5 - 0.15, Math.max(cW * 0.5 + 0.28, W * 0.42)),
    peakY, hasTarp
  };
}

/**
 * Returns required vertical center-to-bottom hardware clearance under a Spreader / Modular / H-Beam
 * so lower ear lugs, drop-links, and resting shackles stay above container roofs and Open-Top tarps (0.0mm pierce).
 */
export function resolveBeamBottomHardwarePadM(state = {}, baseBeamPadM = 0.16) {
  const bt = String(state?.beamType || '');
  const base = Math.max(0.14, Number(baseBeamPadM) || 0.16);
  if (bt === 'modular_truss') return Math.max(base, 0.302);
  if (bt === 'spreader' || bt === 'cascaded') return Math.max(base, 0.26);
  if (bt === 'spatial8' || bt === 'inline8' || bt === 'inline4') return Math.max(base, 0.34);
  if (bt === 'lifting_beam' || bt === 'frame') return Math.max(base, 0.22);
  return base;
}
