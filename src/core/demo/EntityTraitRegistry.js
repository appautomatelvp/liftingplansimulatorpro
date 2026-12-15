// @purpose: Sổ đăng ký tập tính 4 trục thuần SI (Cargo, Rigging, Support/Vehicle A&B, Weight Feel Profile) làm nguồn chân lý cho biên dịch Demo SOP cảng biển (0 DOM, 0 Three.js)
import { resolveIsoSpecFromState } from '../IsoContainerCatalog.js';
import { isStsOhfActive, computeOogOverHeightAboveIsoRoofM } from '../OhfSpecs.js';
import { getTrailerSpecById } from '../TransportFleetCatalog.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const NO_TWISTLOCK_TRAILERS = new Set([
  'PORT_BOMB_CART_45FT', 'SPMT_6AXLE_PPU', 'AUTO_TRANSPORTER_OPEN'
]);

/** Computes physically scaled hoist/jerk/check-lift/suspension feel from cargo mass & liquid slosh sensitivity. */
export function computeWeightFeelProfile(massKg = 24000, sloshSensitive = false) {
  const m = clamp(Number(massKg) || 24000, 1000, 180000);
  const ratio = clamp((m - 2300) / (40000 - 2300), 0, 1);
  const sloshFactor = sloshSensitive ? 0.60 : 1.0; // -40% accel/jerk for ISO Tank / liquid cargo

  const baseHoistAccel = 1.15 - ratio * 0.50; // 1.15x (empty 2.3t) -> 0.65x (heavy 40t+)
  const baseTrolleyAccel = 1.10 - ratio * 0.42;
  const baseJerk = 1.05 - ratio * 0.40;

  return Object.freeze({
    massKg: Math.round(m),
    massT: +(m / 1000).toFixed(2),
    sloshSensitive: Boolean(sloshSensitive),
    sloshAccelMultiplier: sloshFactor,
    hoistAccelScale: +(baseHoistAccel * sloshFactor).toFixed(3),
    trolleyAccelScale: +(baseTrolleyAccel * sloshFactor).toFixed(3),
    jerkLimitScale: +(baseJerk * sloshFactor).toFixed(3),
    sCurveSmoothness: +(0.35 + ratio * 0.45 + (sloshSensitive ? 0.15 : 0)).toFixed(3),
    checkLiftHoldSec: +(0.50 + ratio * 0.40).toFixed(2), // 0.50s..0.90s
    expectedSuspensionSagM: +clamp((m / 1000) * 0.0022, 0.006, 0.095).toFixed(4),
    impactRumbleGain: +clamp(0.28 + ratio * 0.62, 0.25, 0.95).toFixed(3),
    creepSpeedMps: +(clamp((0.36 - ratio * 0.14) * sloshFactor, 0.12, 0.35)).toFixed(3)
  });
}

function resolveCargoTraits(snapshot = {}) {
  const isoSpec = resolveIsoSpecFromState(snapshot);
  const ct = String(snapshot.cargoType || '').toLowerCase();
  const code = String(snapshot.isoCode || isoSpec?.isoCode || '').toUpperCase();
  const massT = Number(snapshot.weight) || (isoSpec?.tareT ? isoSpec.tareT + 18 : 24);
  const massKg = Math.max(500, Math.round(massT * 1000));

  let cargoClass = 'project_heavy';
  let liftInterface = 'padeyes';
  let sloshSensitive = false;
  let hasMovableRoofOrWalls = false;

  if (isoSpec || /^[124L][02589E][GRUPTBV]/.test(code)) {
    liftInterface = 'corner_casting';
    if (/T[0-9]$/.test(code) || ct.includes('tank')) {
      cargoClass = 'iso_tank';
      sloshSensitive = true;
    } else if (/R[0-9]$/.test(code) || ct.includes('reefer')) {
      cargoClass = 'iso_reefer';
    } else if (/U6$/.test(code) || ct.includes('hardtop')) {
      cargoClass = 'iso_hardtop';
      hasMovableRoofOrWalls = true;
    } else if (/U[018]$/.test(code) || ct.includes('opentop') || ct.includes('halfheight')) {
      cargoClass = 'iso_opentop';
      hasMovableRoofOrWalls = true;
    } else if (/P[13]$/.test(code) || ct.includes('flatrack')) {
      cargoClass = 'iso_flatrack';
      hasMovableRoofOrWalls = true;
    } else if (/P0$/.test(code) || ct.includes('platform')) {
      cargoClass = 'iso_platform';
    } else {
      cargoClass = 'iso_dry';
    }
  } else if (/pipe|cylinder|vessel|drum|tank|reel|rotor|shaft/.test(ct)) {
    cargoClass = 'project_cylindrical';
    liftInterface = snapshot.beamType === 'basket' ? 'bottom_cradle' : (snapshot.hitchType === 'choker' ? 'sling_wrap' : 'padeyes');
    sloshSensitive = /tank|vessel/.test(ct);
  } else if (/glass|crate|yacht|boat|car|vehicle|fragile/.test(ct)) {
    cargoClass = 'project_fragile';
    liftInterface = snapshot.beamType === 'basket' ? 'bottom_cradle' : 'sling_wrap';
  }

  const oogOverM = computeOogOverHeightAboveIsoRoofM(snapshot);
  const hasOog = Boolean(snapshot.oogHasCargo && (oogOverM > 0.05 || Number(snapshot.oogOw || 0) > 0.05 || Number(snapshot.oogOl || 0) > 0.05 || cargoClass === 'iso_flatrack' || cargoClass === 'iso_opentop'));
  const hasLashing = Boolean(hasOog || cargoClass === 'iso_flatrack' || cargoClass === 'iso_platform' || !isoSpec);

  return Object.freeze({
    isoCode: code || null,
    isIsoContainer: Boolean(isoSpec),
    cargoClass,
    liftInterface,
    massKg,
    massT: +(massKg / 1000).toFixed(2),
    lengthM: Number(snapshot.L) || isoSpec?.ext?.L || 12.192,
    widthM: Number(snapshot.W) || isoSpec?.ext?.W || 2.438,
    heightM: Number(snapshot.H) || isoSpec?.ext?.H || 2.591,
    hasOog,
    oogOverHeightM: +oogOverM.toFixed(3),
    hasLashing,
    sloshSensitive,
    hasMovableRoofOrWalls
  });
}

function resolveRiggingTraits(snapshot = {}, cargo = {}) {
  const beamType = String(snapshot.beamType || 'none').toLowerCase();
  const stsFleet = String(snapshot.stsFleet || snapshot.stsSuiteFleet || 'twin_sts').toLowerCase();
  const stsAttach = String(snapshot.stsAttachMode || 'direct').toLowerCase();
  const hitchType = String(snapshot.hitchType || 'vertical').toLowerCase();
  const dualHook = Boolean(snapshot.dualHookEnabled || snapshot.dualHook?.enabled || snapshot.craneMode === 'dual_hook');

  let grabMode = 'slings_bridle';
  if (dualHook) {
    grabMode = 'dual_hook_upend';
  } else if (beamType === 'container_spreader' || beamType === 'sts_spreader') {
    if (stsFleet === 'hook_beam' || stsFleet === 'cargo_hook_beam') grabMode = 'sts_hook_beam';
    else if (isStsOhfActive(snapshot) || stsFleet === 'ohf' || stsAttach === 'ohf') grabMode = 'sts_ohf';
    else if (stsAttach === 'cable') grabMode = 'sts_cable';
    else grabMode = 'sts_direct';
  } else if (beamType === 'basket') {
    grabMode = 'beam_basket';
  } else if (beamType === 'frame' || beamType === 'h_frame' || beamType === 'modular_truss' || beamType === 'cascaded' || beamType === 'inline4' || beamType === 'inline8' || beamType === 'spatial8') {
    grabMode = 'beam_hframe';
  } else if (beamType === 'spreader' || beamType === 'lifting_beam') {
    grabMode = 'beam_spreader';
  } else if (hitchType === 'choker' || hitchType === 'basket') {
    grabMode = 'slings_choker';
  } else {
    grabMode = 'slings_bridle';
  }

  const isStsRoofGrab = grabMode === 'sts_direct' || grabMode === 'sts_ohf';
  const hasFlippers = isStsRoofGrab;
  const hasStsTwistlocks = isStsRoofGrab;
  const hasRamshornSwivel = grabMode === 'sts_hook_beam';
  const hasFlexibleSlings = !isStsRoofGrab;
  const taglineCount = Number(snapshot.taglineCount ?? snapshot.mission?.taglineCount ?? (hasFlexibleSlings ? 2 : 0));
  const hasTagline = hasFlexibleSlings && taglineCount > 0;
  const isTwinOrTandem = Boolean(snapshot.stsTwinLift || stsFleet === 'tandem_sts' || String(snapshot.stsSizeMode || '').includes('2x20'));

  return Object.freeze({
    grabMode,
    beamType,
    stsFleet,
    stsAttachMode: stsAttach,
    hasFlippers,
    hasStsTwistlocks,
    hasRamshornSwivel,
    hasFlexibleSlings,
    hasTagline,
    isTwinOrTandem,
    usesCornerCastings: isStsRoofGrab && cargo.liftInterface === 'corner_casting'
  });
}

function resolveSupportTraits(role, trailerId, mode, snapshot = {}, cargo = {}) {
  const hasRig = (role === 'source' && (mode === 'trailer_to_ground' || mode === 'trailer_to_trailer'))
    || (role === 'target' && (mode === 'ground_to_trailer' || mode === 'trailer_to_trailer'));
  if (!hasRig) {
    const useDunnage = Boolean(snapshot.dunnageEnabled !== false && (!cargo.isIsoContainer || snapshot.dunnageBeamCount > 0));
    return Object.freeze({
      role, active: false, trailerId: null,
      supportType: useDunnage ? 'dunnage' : 'ground',
      hasTrailerTwistlocks: false, hasTipperHydraulics: false, has3DofSuspension: false
    });
  }

  const spec = trailerId ? getTrailerSpecById(trailerId) : null;
  const id = String(spec?.id || trailerId || 'SKELETON_40FT_STRAIGHT');
  const twCount = spec ? (Number(spec.twCount) || 0) : (NO_TWISTLOCK_TRAILERS.has(id) ? 0 : 4);
  let supportType = 'trailer_twistlock';
  if (id === 'PORT_BOMB_CART_45FT') supportType = 'trailer_bombcart';
  else if (id === 'CONTAINER_TIPPER_40FT') supportType = 'trailer_tipper';
  else if (id === 'SPMT_6AXLE_PPU') supportType = 'trailer_spmt';
  else if (!cargo.isIsoContainer || /FLATBED|LOWBED|LOWBOY|STEPDECK|ROLL_TRAILER/i.test(id)) supportType = twCount >= 4 && cargo.isIsoContainer ? 'trailer_twistlock' : 'trailer_flatbed_oog';

  const hasTrailerTwistlocks = Boolean(cargo.isIsoContainer && twCount >= 4 && !NO_TWISTLOCK_TRAILERS.has(id));
  const hasTipperHydraulics = id === 'CONTAINER_TIPPER_40FT';
  const has3DofSuspension = id !== 'SPMT_6AXLE_PPU';

  return Object.freeze({
    role, active: true, trailerId: id, supportType,
    hasTrailerTwistlocks, hasTipperHydraulics, has3DofSuspension
  });
}

/** Resolves complete 4-axis trait profile from any SafeLift3D runtime state/layout snapshot (Pure SI). */
export function resolveSimulationTraits(snapshot = {}) {
  const mode = String(snapshot.transportMode || 'none');
  const cargo = resolveCargoTraits(snapshot);
  const rigging = resolveRiggingTraits(snapshot, cargo);
  const rigs = Array.isArray(snapshot.layout?.rigs) ? snapshot.layout.rigs : [];
  const rigAId = rigs.find((r) => r.rigId === 'A')?.trailer?.id || snapshot.transportTrailerAId || null;
  const rigBId = rigs.find((r) => r.rigId === 'B')?.trailer?.id || snapshot.transportTrailerBId || rigAId || null;

  const source = resolveSupportTraits('source', rigAId, mode, snapshot, cargo);
  const target = resolveSupportTraits('target', mode === 'ground_to_trailer' ? rigAId : rigBId, mode, snapshot, cargo);
  const laneCount = mode === 'trailer_to_trailer' ? 2 : ((mode === 'trailer_to_ground' || mode === 'ground_to_trailer') ? 1 : 0);
  const weightFeel = computeWeightFeelProfile(cargo.massKg, cargo.sloshSensitive);

  let branch = 'C_FLEXIBLE_RIGGING';
  if (rigging.grabMode === 'dual_hook_upend') branch = 'D_DUAL_HOOK_UPEND';
  else if (rigging.grabMode === 'sts_ohf') branch = 'B_STS_OHF';
  else if (rigging.grabMode === 'sts_direct') branch = 'A_STS_DIRECT';

  return Object.freeze({
    branch, transportMode: mode, laneCount,
    cargo, rigging, source, target, weightFeel
  });
}
