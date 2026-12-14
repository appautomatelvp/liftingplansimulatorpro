// @purpose: Áp dụng đầy đủ tham số mở chạy thử 3D từ Cẩm nang 2D/3D, Thư viện mẫu & Công cụ tính vào state khởi động Xưởng 3D (đủ 35 mã ISO + OOG + 8 Hàng Dự Án)
import { getIsoContainerSpec, isIsoContainerCargoType } from '../core/IsoContainerCatalog.js';

const PROJECT_CARGOS = new Set([
  'crate', 'transformer', 'vessel', 'wind_nacelle', 'excavator', 'boat', 'pipe', 'car', 'offshore_skid'
]);
const VALID_BEAMS = new Set(['spreader', 'lifting_beam', 'frame', 'container_spreader', 'none', 'basket']);
const VALID_CRANES = new Set(['hook_only', 'mobile_telescopic', 'crawler', 'gantry']);
const VALID_SLINGS = new Set(['wire', 'chain', 'web', 'round_sling', 'grommet']);

function isValidCargo(c) {
  return Boolean(c && (PROJECT_CARGOS.has(c) || isIsoContainerCargoType(c)));
}

export function parseLaunchQueryParams(search = '') {
  if (!search || typeof search !== 'string') return null;
  const qs = new URLSearchParams(search);
  const sample = qs.get('sample') || '';
  const fromTool = qs.get('fromTool') || '';
  const rawCargo = qs.get('cargo') || '';
  const cargo = isValidCargo(rawCargo) ? rawCargo : null;
  const isoSpec = getIsoContainerSpec(qs.get('iso') || '');
  const iso = isoSpec ? isoSpec.isoCode : null;
  const variant = qs.get('variant') || null;
  const color = qs.get('color') || null;
  const oog = qs.has('oog') ? qs.get('oog') : null;
  const bows = qs.has('bows') ? qs.get('bows') : null;
  const beam = VALID_BEAMS.has(qs.get('beam') || '') ? qs.get('beam') : null;
  const rawStsAttach = qs.get('stsAttach') || '';
  const stsAttach = (rawStsAttach === 'ohf' || rawStsAttach === 'cable' || rawStsAttach === 'direct') ? rawStsAttach : null;
  const stsFleet = qs.get('stsFleet') || null;
  const stsMode = qs.get('stsMode') || null;
  const stsLocks = qs.has('stsLocks') ? qs.get('stsLocks') !== '0' : null;
  const stsFlippers = qs.get('stsFlippers') || null;
  const crane = VALID_CRANES.has(qs.get('crane') || '') ? qs.get('crane') : null;
  const slingType = VALID_SLINGS.has(qs.get('slingType') || '') ? qs.get('slingType') : null;
  const num = (k, min, max) => {
    if (!qs.has(k)) return null;
    const v = Number(qs.get(k));
    return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : null;
  };
  const twinGap = num('twinGap', 0.076, 1.600);
  const tandemGap = num('tandemGap', 0.120, 1.600);
  const hookSwivel = num('hookSwivel', 0, 360);
  const load = num('load', 0.5, 250);
  const L = num('L', 1, 30);
  const W = num('W', 0.6, 12);
  const H = num('H', 0.3, 12);
  const oogL = num('oogL', 0.8, 20);
  const oogW = num('oogW', 0.6, 6);
  const oogH = num('oogH', 0.5, 6);
  const oogOh = num('oogOh', -2, 6);
  const oogOwL = num('oogOwL', -1.2, 3);
  const oogOwR = num('oogOwR', -1.2, 3);
  const oogOlF = num('oogOlF', -5, 4);
  const oogOlR = num('oogOlR', -5, 4);
  const cogX = num('cogX', -8, 8);
  const cogZ = num('cogZ', -4, 4);
  if (!sample && !fromTool && !cargo && !iso && !beam && !crane && !slingType && load == null && L == null) return null;
  return { sample, fromTool, cargo, iso, variant, color, oog, bows, oogL, oogW, oogH, oogOh, oogOwL, oogOwR, oogOlF, oogOlR, beam, stsFleet, stsAttach, stsMode, twinGap, tandemGap, hookSwivel, stsLocks, stsFlippers, crane, slingType, load, L, W, H, cogX, cogZ };
}

function applyDeckOogDeltasFromParams(state, spec, params) {
  const isPlat = spec.category === 'platform';
  const deckH = spec.deckTopY || (isPlat ? 0.646 : 0.620);
  if (params.oogOh != null) state.oogOh = params.oogOh;
  if (params.oogOwL != null) state.oogOwL = isPlat ? Math.min(0.40, params.oogOwL) : params.oogOwL;
  if (params.oogOwR != null) state.oogOwR = isPlat ? Math.min(0.40, params.oogOwR) : params.oogOwR;
  if (params.oogOlF != null) state.oogOlF = isPlat ? params.oogOlF : Math.min(-0.40, params.oogOlF);
  if (params.oogOlR != null) state.oogOlR = isPlat ? params.oogOlR : Math.min(-0.40, params.oogOlR);
  if (params.oogL != null && params.oogOlF == null && params.oogOlR == null) {
    state.oogCargoL = params.oogL;
    const dl = (params.oogL - state.L) * 0.5;
    state.oogOlF = isPlat ? dl : Math.min(-0.40, dl);
    state.oogOlR = isPlat ? dl : Math.min(-0.40, dl);
  }
  if (params.oogW != null && params.oogOwL == null && params.oogOwR == null) {
    state.oogCargoW = params.oogW;
    const dw = (params.oogW - state.W) * 0.5;
    state.oogOwL = isPlat ? Math.min(0.40, dw) : dw;
    state.oogOwR = isPlat ? Math.min(0.40, dw) : dw;
  }
  if (params.oogH != null && params.oogOh == null) {
    state.oogCargoH = params.oogH;
    const totalTop = deckH + 0.13 + params.oogH;
    state.oogOh = Math.round((totalTop - state.H) * 100) / 100;
  }
}

export function applyUrlLaunchParamsToSim({ search, state, hooks = {}, doc = typeof document !== 'undefined' ? document : null }) {
  const params = parseLaunchQueryParams(search);
  if (!params || !state) return null;

  const isoSpec = getIsoContainerSpec(params.iso || params.cargo);
  let hasCustomOog = false;

  if (isoSpec) {
    state.cargoType = isoSpec.legacyType;
    state.isoCode = isoSpec.isoCode;
    state.tareT = isoSpec.tareT;
    state.maxPayloadT = isoSpec.maxPayloadT;
    state.maxGrossT = isoSpec.maxGrossT;
    state.measuredDeckTopY = isoSpec.deckTopY;
    const isCollapsed = isoSpec.variantType === 'wall' && params.variant === 'collapsed';
    state.isoVariant = params.variant || (isoSpec.variantType === 'wall' ? 'erected' : (isoSpec.variantType === 'roof' ? 'closedRoof' : 'default'));
    if (params.variant === 'withTarp') state.oogTarp = true;
    if (params.variant === 'noTarp') state.oogTarp = false;
    if (params.bows !== null) state.oogRoofBows = params.bows !== '0';
    if (params.color) state.containerColor = params.color;
    const isDeckOog = isoSpec.category === 'flatrack' || isoSpec.category === 'platform';
    state.oogHasCargo = params.oog !== null ? (params.oog === '1') : isDeckOog;
    state.L = isoSpec.ext.L;
    state.W = isoSpec.ext.W;
    state.H = isCollapsed && isoSpec.collapsedH ? isoSpec.collapsedH : isoSpec.ext.H;
    const hasAnyOogDim = params.oogL != null || params.oogW != null || params.oogH != null
      || params.oogOh != null || params.oogOwL != null || params.oogOwR != null || params.oogOlF != null || params.oogOlR != null;
    if (isDeckOog && state.oogHasCargo && hasAnyOogDim) {
      applyDeckOogDeltasFromParams(state, isoSpec, params);
      hasCustomOog = true;
    } else if (!isDeckOog && state.oogHasCargo && (params.oogL != null || params.oogW != null || params.oogH != null)) {
      if (params.oogL != null) state.oogCargoL = params.oogL;
      if (params.oogW != null) state.oogCargoW = params.oogW;
      if (params.oogH != null) state.oogCargoH = params.oogH;
      hasCustomOog = true;
    }
  } else if (params.cargo) {
    state.cargoType = params.cargo;
    state.isoCode = null;
    state.oogHasCargo = false;
    state.oogTarp = false;
  }

  if (params.beam) {
    state.beamType = params.beam;
    if (params.beam === 'lifting_beam') {
      state.liftingBeamTopMode = 'direct_hook';
      state.liftingBeamBottomMode = 'cable';
    }
    if (params.beam === 'container_spreader') {
      if (params.stsFleet) state.stsFleetFamily = params.stsFleet;
      state.stsAttachMode = params.stsAttach || (params.stsFleet === 'ohf' ? 'ohf' : (params.stsFleet === 'hook_beam' || params.stsFleet === 'headblock' ? 'cable' : 'direct'));
      if (params.stsMode) state.stsIsoMode = params.stsMode;
      if (params.twinGap != null) state.stsTwinGapM = params.twinGap;
      if (params.tandemGap != null) state.stsTandemGapM = params.tandemGap;
      if (params.hookSwivel != null) state.stsHookSwivelDeg = params.hookSwivel;
      if (params.stsLocks !== null) state.stsTwistlocksLocked = params.stsLocks;
      if (params.stsFlippers) state.stsFlippersDown = params.stsFlippers === 'down';
      const inferredFt = params.stsMode?.includes('45') ? 45 : (params.stsMode?.includes('30') ? 30 : (params.stsMode === '20ft' ? 20 : null));
      state.stsSizeFt = inferredFt || ((state.L || params.L || 12) >= 13 ? 45 : ((state.L || params.L || 12) >= 10 ? 40 : 20));
    }
  }
  if (params.crane) state.craneType = params.crane;
  if (params.slingType) state.slingType = params.slingType;

  if ((params.cargo && params.cargo !== 'flatrack') || params.iso || params.beam || params.L != null) {
    state.slingUserSet = false;
    state.upperSlingLength = null;
    state.lowerSlingLength = null;
    hooks.releaseBeamLengthOverrides?.();
    if (state.gear?.beam) state.gear.beam.lengthM = null;
  }
  if (params.slingType && params.slingType !== 'chain' && state.gear) {
    const clearGrade = (arr) => Array.isArray(arr) && arr.forEach((c) => { c.slingType = null; c.grade = null; });
    clearGrade(state.gear.uppers);
    clearGrade(state.gear.legs);
  }

  // Strictly lock ISO shell L/W/H to ISO 668; apply user-edited L/W/H freely for Project Cargos!
  const nextL = isoSpec ? state.L : (params.L ?? state.L);
  const nextW = isoSpec ? state.W : (params.W ?? state.W);
  const nextH = isoSpec ? state.H : (params.H ?? state.H);
  const nextWeight = params.load ?? state.weight;
  const nextCogX = params.cogX ?? (params.cargo && params.cargo !== 'flatrack' ? 0 : state.cogX);
  const nextCogZ = params.cogZ ?? (params.cargo && params.cargo !== 'flatrack' ? 0 : state.cogZ);
  const nextCogY = params.cargo && params.cargo !== 'flatrack' ? 0 : (state.cogY || 0);

  if (typeof hooks.setDimAndCoG === 'function') {
    hooks.setDimAndCoG({ L: nextL, W: nextW, H: nextH, weight: nextWeight, cogX: nextCogX, cogY: nextCogY, cogZ: nextCogZ });
  } else {
    Object.assign(state, { L: nextL, W: nextW, H: nextH, weight: nextWeight, cogX: nextCogX, cogY: nextCogY, cogZ: nextCogZ });
  }
  if (params.load != null) {
    state.weight = nextWeight;
    state.weightUserSet = true;
    if (doc) {
      const setVal = (id, val) => { const el = doc.getElementById(id); if (el) el.value = String(val); };
      setVal('inp-Weight', nextWeight);
      setVal('num-Weight', nextWeight);
      const vw = doc.getElementById('v-Weight');
      if (vw) vw.textContent = String(nextWeight);
    }
  }
  hooks.autoSizeGearForLoad?.(nextWeight, { betaWorstDeg: 40 });
  if (state.beamType === 'container_spreader') {
    hooks.resolveStsFitToCargo?.();
    hooks.applyStsSpreaderSize?.(state.stsSizeFt || 40, { skipCargo: true });
  }

  if (doc) {
    const activate = (sel, attr, val) => doc.querySelectorAll(sel).forEach((c) => c.classList.toggle('active', c.dataset[attr] === val));
    activate('#cargo-library .card-btn', 'cargo', state.cargoType);
    activate('#crane-store .card-btn', 'crane', state.craneType);
    activate('#beam-store .card-btn', 'beam', state.beamType);
    activate('#sling-store .card-btn', 'sling', state.slingType);
  }
  hooks.syncOogCargoUI?.(!hasCustomOog);
  if (typeof window !== 'undefined') window.syncIsoDimensionLockUi?.();
  return params;
}
