// @purpose: Bộ quét DNA hiện trường 4 trục thuần SI (Cargo, Rigging, Support/Vehicle, PhysicsDrama) và bộ lọc Motivated Shot Opportunities không sinh shot giả (0 DOM/Three.js)
import { resolveSimulationTraits } from './EntityTraitRegistry.js';
import { resolveIsoSpecFromState } from '../IsoContainerCatalog.js';

const opp = (anchorId, reasonWhy, activePhaseWindow, targetRadiusM, preferredElevationDeg, fovRangeDeg, priority = 5) => Object.freeze({
  anchorId, reasonWhy,
  activePhaseWindow: Object.freeze([...activePhaseWindow]),
  targetRadiusM, preferredElevationDeg,
  fovRangeDeg: Object.freeze([...fovRangeDeg]), priority
});

function scanCargoDna(snapshot = {}, traits = {}) {
  const isoSpec = resolveIsoSpecFromState(snapshot);
  const ct = String(snapshot.cargoType || '').toLowerCase();
  const code = String(snapshot.isoCode || isoSpec?.isoCode || traits.cargo?.isoCode || '').toUpperCase();
  const cat = String(isoSpec?.category || '').toLowerCase();
  let kind = 'project_generic';

  if (cat === 'reefer' || /R[0-9]$/.test(code) || ct.includes('reefer')) kind = 'reefer';
  else if (cat === 'tank' || /T[0-9]$/.test(code) || ct.includes('tank')) kind = 'tank';
  else if (cat === 'flatrack' || cat === 'platform' || /P[013]$/.test(code) || ct.includes('flatrack') || ct.includes('platform')) kind = 'flatrack_oog';
  else if (cat === 'opentop' || cat === 'hardtop' || /U[0168]$/.test(code) || ct.includes('opentop') || ct.includes('hardtop')) kind = 'opentop_oog';
  else if (isoSpec || /^[124L][02589E][G]/.test(code) || ct.includes('iso')) kind = 'dry';
  else if (/transformer/.test(ct)) kind = 'transformer';
  else if (/machinery|press|turbine|generator|engine/.test(ct)) kind = 'machinery';
  else if (/pipe|cylinder|vessel|drum/.test(ct)) kind = 'pipe';
  else if (/coil/.test(ct)) kind = 'coil';
  else if (/boat|yacht|craft/.test(ct)) kind = 'boat';
  else if (/car|bus|truck|vehicle|auto/.test(ct)) kind = 'car';
  else if (/wood|crate|timber|pallet/.test(ct)) kind = 'wooden_crate';

  const dimsM = Object.freeze({
    L: +(Number(snapshot.L) || isoSpec?.ext?.L || traits.cargo?.lengthM || 12.192).toFixed(3),
    W: +(Number(snapshot.W) || isoSpec?.ext?.W || traits.cargo?.widthM || 2.438).toFixed(3),
    H: +(Number(snapshot.H) || isoSpec?.ext?.H || traits.cargo?.heightM || 2.591).toFixed(3)
  });
  const isIsoContainer = Boolean(isoSpec || ['dry', 'reefer', 'tank', 'flatrack_oog', 'opentop_oog'].includes(kind));
  const hasOog = Boolean(traits.cargo?.hasOog || snapshot.oogHasCargo || kind === 'flatrack_oog' || kind === 'opentop_oog');
  return Object.freeze({
    kind, isIsoContainer, isoCode: code || null, dimsM, hasOog,
    oogOverHeightM: +(traits.cargo?.oogOverHeightM || Number(snapshot.oogOh) || 0).toFixed(3),
    hasDoor4Bay: isIsoContainer && (kind === 'dry' || kind === 'reefer' || kind === 'opentop_oog'),
    hasReeferUnit: kind === 'reefer',
    hasTankBarrel: kind === 'tank',
    hasBoatHull: kind === 'boat',
    sloshSensitive: Boolean(traits.cargo?.sloshSensitive || kind === 'tank')
  });
}

function scanRiggingDna(snapshot = {}, traits = {}, cargoDna = {}) {
  const beamType = String(snapshot.beamType || traits.rigging?.beamType || 'none').toLowerCase();
  const stsFleet = String(snapshot.stsFleet || snapshot.stsSuiteFleet || traits.rigging?.stsFleet || 'twin_sts').toLowerCase();
  const stsAttach = String(snapshot.stsAttachMode || traits.rigging?.stsAttachMode || 'direct').toLowerCase();
  const slingMaterial = String(snapshot.slingType || 'wire').toLowerCase();
  let kind = 'Direct_Slings';

  if (beamType === 'container_spreader' || beamType === 'sts_spreader') {
    if (stsFleet === 'hook_beam' || stsFleet === 'cargo_hook_beam') kind = 'STS_Cable';
    else if (stsAttach === 'ohf' || stsFleet === 'ohf') kind = 'STS_OHF';
    else if (stsAttach === 'cable') kind = 'STS_Cable';
    else kind = 'STS_Direct';
  } else if (beamType === 'spreader' || beamType === 'modular_truss') kind = 'Modular_Spreader';
  else if (beamType === 'lifting_beam') kind = 'Lifting_Beam';
  else if (/^(frame|h_frame|cascaded|inline4|inline8|spatial8)$/.test(beamType)) kind = 'H_Beam';
  else if (beamType === 'basket' || (cargoDna.kind === 'boat' && snapshot.hitchType === 'basket')) kind = 'Webbing_VCradle';

  const hasStsTwistlocks = kind === 'STS_Direct' || kind === 'STS_OHF';
  const hasFlippers = hasStsTwistlocks;
  const hasModularFlanges = kind === 'Modular_Spreader';
  const hasBeamStructure = kind === 'H_Beam' || kind === 'Lifting_Beam' || kind === 'Modular_Spreader';
  const hasBoatBellyCradle = cargoDna.kind === 'boat' || kind === 'Webbing_VCradle';

  return Object.freeze({
    kind, beamType, slingMaterial,
    hasFlippers, hasStsTwistlocks,
    hasOhfFrame: kind === 'STS_OHF',
    hasModularFlanges,
    hasBeamStructure,
    hasForgedHookAndShackles: !hasStsTwistlocks,
    hasBoatBellyCradle,
    hasFlexibleSlings: !hasStsTwistlocks,
    hasRamshornSwivel: Boolean(traits.rigging?.hasRamshornSwivel)
  });
}

function scanSupportDna(snapshot = {}, traits = {}) {
  const mode = String(snapshot.transportMode || traits.transportMode || 'none').toLowerCase();
  const trA = String(traits.source?.trailerId || snapshot.transportTrailerAId || '');
  const trB = String(traits.target?.trailerId || snapshot.transportTrailerBId || '');
  const joined = `${trA} ${trB}`;
  let kind = 'yard_ground_only';
  if (mode === 'trailer_to_trailer') kind = 'two_trucks';
  else if (mode === 'trailer_to_ground') kind = 'truck_to_ground';
  else if (mode === 'ground_to_trailer') kind = 'ground_to_truck';

  const hasAnyTruck = kind !== 'yard_ground_only';
  if (hasAnyTruck && /CONTAINER_TIPPER_40FT/i.test(joined)) kind = 'tipper_chassis';
  else if (hasAnyTruck && /SPMT_6AXLE_PPU|LOWBED|LOWBOY|ROLL_TRAILER/i.test(joined)) kind = 'spmt_heavy';

  const truckCount = mode === 'trailer_to_trailer' ? 2 : (hasAnyTruck ? 1 : 0);
  const hasTrailerTwistlocks = hasAnyTruck && Boolean(traits.source?.hasTrailerTwistlocks || traits.target?.hasTrailerTwistlocks);
  const hasAirOrLeafSuspension = hasAnyTruck && Boolean(traits.source?.has3DofSuspension || traits.target?.has3DofSuspension);
  const hasTipperRam = hasAnyTruck && Boolean(traits.source?.hasTipperHydraulics || traits.target?.hasTipperHydraulics || /CONTAINER_TIPPER_40FT/i.test(joined));

  return Object.freeze({
    kind, transportMode: mode, hasAnyTruck, truckCount,
    hasTrailerTwistlocks, hasAirOrLeafSuspension, hasTipperRam,
    hasDunnage: snapshot.dunnageEnabled !== false,
    trailerAId: hasAnyTruck ? (trA || null) : null,
    trailerBId: truckCount === 2 ? (trB || null) : null
  });
}

function scanPhysicsDramaDna(snapshot = {}, cargoDna = {}) {
  const massT = +(Number(snapshot.weight) || 24).toFixed(2);
  const maxRefT = cargoDna.isIsoContainer ? 34 : 55;
  const loadRatio = +Math.min(1.5, Math.max(0.05, massT / maxRefT)).toFixed(3);
  const cogX = Number(snapshot.cogX) || 0, cogZ = Number(snapshot.cogZ) || 0;
  const eccentricOffsetM = +Math.hypot(cogX, cogZ).toFixed(3);
  const windMs = Number(snapshot.windSpeedMs ?? snapshot.windMs) || 3.5;
  const rainMmH = Number(snapshot.rainRateMmH ?? snapshot.rainMmH) || 0;
  const sky = String(snapshot.skyTime || '09:00');
  return Object.freeze({
    massT, loadRatio,
    weightTier: massT >= 28 ? 'heavy_extreme' : (massT <= 6 ? 'light' : 'medium'),
    eccentricOffsetM,
    hasEccentricCog: eccentricOffsetM >= 0.25,
    windMs, rainMmH,
    isWetQuay: rainMmH > 2,
    isGoldenHour: /17:|18:|06:|07:|sunset|dawn|dusk/i.test(sky)
  });
}

/** Builds strictly DNA-filtered Motivated Shot Opportunities (0 phantom truck or flipper shots). */
export function buildMotivatedShotOpportunities(dna = {}) {
  const { cargoDna, riggingDna, supportDna } = dna;
  const out = [];
  if (riggingDna.hasFlippers) {
    out.push(opp('FLIPPER_VSCOOP_GUIDE', 'Hydraulic V-Scoop flippers align spreader onto container corners', [1, 7], 1.15, 16, [30, 38], 9));
    out.push(opp('STS_TWISTLOCK_HEAD', 'Rotary STS twistlock 0->90 deg locking state + LED status', [1, 7], 1.05, 14, [28, 36], 8));
  }
  if (riggingDna.hasOhfFrame) {
    out.push(opp('OHF_CLEARANCE_FRAME', 'Overheight Frame +2.0m clearance gap above OOG cargo', [1, 6], 1.95, 14, [34, 44], 9));
  }
  if (riggingDna.hasForgedHookAndShackles) {
    out.push(opp('SHACKLE_THIMBLE_PADEYE', '1-DOF forged bow shackle + teardrop thimble eye seating on padeye', [0, 6], 0.72, 12, [28, 36], 10));
    out.push(opp('HOOK_BLOCK_LATCH_SHEAVE', 'Hook block spring safety latch, master link & rotating sheave', [1, 6], 0.92, 14, [30, 38], 8));
  }
  if (riggingDna.hasModularFlanges) {
    out.push(opp('MODULAR_FLANGE_DROPLINK', '10-bolt modular strut flange & pivoting forged drop-link', [0, 6], 0.95, 12, [30, 38], 9));
  } else if (riggingDna.hasBeamStructure) {
    out.push(opp('HBEAM_SPREADER_LUGS', 'Spreader/H-Beam welded padeyes and stiffened web ribs', [0, 6], 1.45, 15, [32, 42], 8));
  }
  if (riggingDna.hasBoatBellyCradle) {
    out.push(opp('BOAT_BELLY_VCRADLE', 'Wide webbing belly-band cradle hugging V-shaped hull', [0, 7], 1.55, 11, [34, 44], 9));
  }
  if (cargoDna.hasOog) {
    out.push(opp('OOG_LASHING_AND_HEADROOM', 'OOG protruding cargo envelope, lashing & sling clearance', [1, 6], 1.75, 16, [34, 44], 8));
  }
  if (cargoDna.hasReeferUnit) {
    out.push(opp('REEFER_MACHINERY_FRONT', 'Reefer refrigeration bulkhead machinery & CoG offset side', [0, 7], 1.35, 12, [32, 40], 7));
  } else if (cargoDna.hasTankBarrel) {
    out.push(opp('TANK_BARREL_FRAME_WALKWAY', 'ISO tank stainless drum, baffle frame & anti-slosh glide', [0, 7], 1.55, 15, [34, 42], 7));
  } else if (cargoDna.hasDoor4Bay) {
    out.push(opp('ISO_DOOR_CSC_SEAL', '4-bay ISO 6346 door markings, seal rod & CSC data plate', [0, 7], 1.38, 11, [30, 38], 7));
  }

  if (supportDna.hasAnyTruck) {
    if (supportDna.hasTrailerTwistlocks) {
      out.push(opp('TRAILER_TWISTLOCK_NEAREST', 'Chassis corner twistlock 0<->90 deg & flush bolster seat', [1, 7], 0.85, 12, [28, 36], 10));
    }
    if (supportDna.hasAirOrLeafSuspension) {
      out.push(opp('AIR_BELLOWS_AND_FIFTH_WHEEL', 'Dual-tire bogie air-ride bellows & tractor fifth-wheel squat', [2, 7], 1.45, 9, [32, 40], 9));
    }
    if (supportDna.hasTipperRam) {
      out.push(opp('TIPPER_HYDRAULIC_RAM', 'Tipping trailer hydraulic ram at 0.0 deg seated position', [0, 6], 1.60, 11, [34, 42], 8));
    }
    out.push(opp('CHASSIS_BOLSTER_TRACK', 'Trailer deck bolster spine alignment during precision touchdown', [5, 7], 1.70, 14, [34, 42], 9));
  } else {
    out.push(opp('DUNNAGE_CLEARANCE_GAP', 'Timber dunnage sleepers / quay concrete touchdown gap', [0, 7], 1.45, 9, [32, 40], 9));
    out.push(opp('YARD_CORNER_LANDING_PAD', 'Yellow quay landing corner marks & base clearance', [5, 7], 1.65, 16, [34, 44], 8));
  }

  out.push(opp('COG_TILT_PIVOT', 'Center of gravity balance, sling angle beta & pendulum sway', [2, 5], Math.max(2.0, cargoDna.dimsM.W * 1.1), 16, [36, 44], 7));
  out.push(opp('FULL_RIG_HERO_CONTEXT', 'Full active rigging + cargo + real support establishing context', [0, 7], Math.max(4.5, cargoDna.dimsM.L * 0.65), 18, [44, 50], 6));
  return Object.freeze(out);
}

/** Scans user configuration snapshot into pure SI 4-axis SceneDNA + filtered MotivatedShotOpportunities. */
export function scanDemoSceneDna(snapshot = {}) {
  const traits = resolveSimulationTraits(snapshot);
  const cargoDna = scanCargoDna(snapshot, traits);
  const riggingDna = scanRiggingDna(snapshot, traits, cargoDna);
  const supportDna = scanSupportDna(snapshot, traits);
  const physicsDramaDna = scanPhysicsDramaDna(snapshot, cargoDna);
  const partial = { branch: traits.branch, cargoDna, riggingDna, supportDna, physicsDramaDna };
  const opportunities = buildMotivatedShotOpportunities(partial);
  const opportunityMap = {};
  for (let i = 0; i < opportunities.length; i++) opportunityMap[opportunities[i].anchorId] = opportunities[i];
  return Object.freeze({ ...partial, opportunities, opportunityMap: Object.freeze(opportunityMap) });
}
