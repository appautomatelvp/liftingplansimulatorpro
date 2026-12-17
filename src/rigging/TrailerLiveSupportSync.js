// @purpose: Đồng bộ 1-lần/frame lực tựa & độ nhún sống giữa Container ↔ Mặt tựa rơ-moóc (chốt chống pogo, không trễ frame)
import { evaluatePerTrailerContact } from '../core/PerTrailerContactForceSolver.js';
import { HEAVY_DECK_DROP_MIN_SPEED_MPS } from './HeavyDropChassisShockSolver.js';
import { getActiveTransportFleetRoot } from '../graphics/TransportRigBuilder.js';

export function driveSingleTrailerSuspension(r, state, phy, dt = 1 / 60) {
  if (!r?.step) return;
  if (phy?._v83DemoLandingActive || !phy?.cargoPos) {
    r.step(dt);
    return;
  }

  const cH = Number(state?.H) || 2.591;
  const cL = Number(state?.L) || 6.058;
  const cW = Number(state?.W) || 2.438;
  const massT = Math.max(0.5, Number(state?.weight) || 24);
  const rigTareT = Math.max(0, Number(state?.stsFleetTareT || state?.gear?.beam?.weightT) || 0);
  const hookLoadT = Math.max(0, Number(phy.hookLoadT) || 0);
  const cargoBottomY = Number(phy.cargoPos.y) - cH * 0.5;
  const liveSeatY = typeof r.getSupportTopY === 'function' ? r.getSupportTopY() : (Number(r.baseSupportY) || 1.45);
  const gapToLive = cargoBottomY - liveSeatY;

  const loweringCmd = Boolean(phy._setDownActive || (Number(phy.hoistSpeed) || 0) < -0.01 || (phy.hookTarget && phy.hookPos && phy.hookTarget.y < phy.hookPos.y - 0.015));
  const liftingUp = !loweringCmd && Boolean(phy.autoHoistActive || (Number(phy.hoistSpeed) || 0) > 0.02 || (Number(phy.cargoVel?.y) || 0) > 0.04);
  const craneFrac = Math.max(0, Math.min(1, (hookLoadT - rigTareT) / massT));
  const rawHoistFrac = gapToLive > 0.065 ? 1 : (liftingUp ? craneFrac : Math.min(craneFrac, gapToLive <= 0.030 ? 0 : 0.25));

  const q = phy.cargoQuat;
  const pitchBiasX = q ? Math.max(-1.8, Math.min(1.8, (2 * (q.w * q.z + q.x * q.y)) * cL * 0.45)) : 0;
  const rollBiasZ = q ? Math.max(-0.9, Math.min(0.9, (2 * (q.w * q.x - q.y * q.z)) * cW * 0.45)) : 0;
  const baseCogX = (Number(state?.cogX) || 0) + pitchBiasX;
  const baseCogZ = (Number(state?.cogZ) || 0) + rollBiasZ;

  const fp = r.deckFootprintWorld;
  const cx = r.bolsterCenterWorld?.[0] ?? (fp ? (fp.minX + fp.maxX) * 0.5 : 0);
  const cz = r.bolsterCenterWorld?.[1] ?? (fp ? (fp.minZ + fp.maxZ) * 0.5 : 0);
  const ct = evaluatePerTrailerContact({
    trailer: { centerX: cx, centerZ: cz, deckFootprint: fp, baseSupportY: liveSeatY, heaveY: 0, lengthM: r.state.trailerLengthM, widthM: r.state.trailerWidthM },
    cargo: { cargoX: phy.cargoPos.x, cargoZ: phy.cargoPos.z, cargoBottomY, cargoL: cL, cargoW: cW, massT, hoistTensionFrac: rawHoistFrac, cogOffsetXM: baseCogX, cogOffsetZM: baseCogZ }
  });

  const inFp = Boolean(ct.inFootprint);
  const liftingClear = gapToLive > 0.065 || !inFp;
  const touchingNow = inFp && (gapToLive <= 0.030 || ((Number(phy.groundClearance) || 0) <= 0.025 && Math.abs(gapToLive) <= 0.095));
  const wasLatched = Boolean(r._contactLatched);
  r._contactLatched = liftingClear ? false : (touchingNow || wasLatched);

  const effLoadT = (r._contactLatched && !liftingUp && ct.contactMode !== 'graze') ? (massT * (1 - rawHoistFrac)) : ct.effectiveLoadT;
  const effLeverX = (r._contactLatched && inFp && ct.contactMode !== 'graze') ? (baseCogX + ((Number(phy.cargoPos.x) || 0) - cx)) : ct.leverX;
  const effLeverZ = (r._contactLatched && inFp && ct.contactMode !== 'graze') ? (baseCogZ + ((Number(phy.cargoPos.z) || 0) - cz)) : ct.leverZ;

  const prevT = r.state.targetLoadT || 0;
  const vyNow = Math.min(Number(phy.cargoVel?.y) || 0, Number(phy.hoistSpeed) || 0);
  const rawFreeFallVy = Number(phy.cargoVel?.y) || 0;
  const hardDropVy = (rawFreeFallVy <= -HEAVY_DECK_DROP_MIN_SPEED_MPS && (phy.freeFall || (phy.cables || []).some((c) => c?.broken)))
    ? Math.max(-10.5, rawFreeFallVy)
    : 0;
  const impactVyMps = (!wasLatched && r._contactLatched && effLoadT > 1.5)
    ? (hardDropVy < 0 ? hardDropVy : Math.max(-0.28, Math.min(0, vyNow * 0.85)))
    : 0;
  r._lastHeavyDropVyMps = hardDropVy < 0 && !wasLatched && r._contactLatched ? -hardDropVy : 0;

  const stsSeatedKg = (state?.beamType === 'container_spreader' && effLoadT > 1.0 && rawHoistFrac < 0.25)
    ? Math.max(0, (Number(state?.stsFleetTareT) || 10.5) * 1000)
    : 0;
  const needsUpdate = Math.abs(effLoadT - prevT) > 0.15
    || Math.abs(effLeverX - r.state.cogOffsetXM) > 0.04
    || Math.abs(effLeverZ - r.state.cogOffsetZM) > 0.04
    || Math.abs(stsSeatedKg - (r.state.spreaderSeatedMassKg || 0)) > 400
    || impactVyMps < -0.05;

  if (needsUpdate) {
    if (stsSeatedKg > 0 && r.setCombinedLoad) {
      r.setCombinedLoad({ cargoMassKg: effLoadT * 1000, spreaderSeatedMassKg: stsSeatedKg, leverX: effLeverX, leverZ: effLeverZ, impactVyMps });
    } else {
      r.setLoadT(effLoadT, { leverX: effLeverX, leverZ: effLeverZ, impactVyMps });
    }
  }
  r.step(dt);
}

/** Keeps seated cargo (and STS spreader when resting on cargo) riding flush 0.0mm with live trailer suspension heave/squat. */
export function syncSeatedCargoVisualWithLiveSuspension({ state, phy, cargoRootGroup, spreaderRootGroup = null, scene = null } = {}) {
  if (!state?.transportMode || state.transportMode === 'none' || !cargoRootGroup || !phy?.cargoPos) return 0;
  const rigs = getActiveTransportFleetRoot(scene)?.userData?.suspensionRigs;
  if (!rigs) return 0;
  const cH = Number(state.H) || 2.591, cBot = Number(phy.cargoPos.y) - cH * 0.5;
  const cx = Number(phy.cargoPos.x) || 0, cz = Number(phy.cargoPos.z) || 0;
  for (const r of Object.values(rigs)) {
    const fp = r?.deckFootprintWorld;
    if (!fp || !r._contactLatched) continue;
    if (cx < fp.minX - 0.18 || cx > fp.maxX + 0.18 || cz < fp.minZ - 0.18 || cz > fp.maxZ + 0.18) continue;
    const gap = cBot - (Number(r.baseSupportY) || 1.45);
    if (gap > 0.065) continue;
    const w = 1 - Math.max(0, Math.min(1, (gap - 0.020) / 0.045));
    const dy = (typeof r.getLiveSprungOffsetY === 'function' ? r.getLiveSprungOffsetY() : 0) * w;
    if (Math.abs(dy) < 1e-6) return 0;
    cargoRootGroup.position.y += dy;
    if (phy?.cargoPos) phy.cargoPos.y += dy;
    const massT = Math.max(0.5, Number(state.weight) || 24), rigT = Math.max(0, Number(state.stsFleetTareT || state.gear?.beam?.weightT) || 0);
    const hoistFrac = Math.max(0, Math.min(1, ((Number(phy.hookLoadT) || 0) - rigT) / massT));
    if (spreaderRootGroup && state.beamType === 'container_spreader' && hoistFrac < 0.25) spreaderRootGroup.position.y += dy;
    return dy;
  }
  return 0;
}
