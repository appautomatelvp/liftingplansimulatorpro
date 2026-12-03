// @purpose: Áp dụng đầy đủ tham số mở chạy thử 3D từ Thư viện 8 mẫu (/gallery/, /vi/thu-vien-mau/) và 4 công cụ tính miễn phí vào state khởi động Xưởng 3D
const VALID_CARGOS = new Set([
  'container', 'iso40', 'iso40hc', 'flatrack', 'opentop', 'isotank', 'reefer',
  'crate', 'transformer', 'vessel', 'wind_nacelle', 'excavator', 'boat', 'pipe', 'platform', 'car'
]);
const VALID_BEAMS = new Set(['spreader', 'lifting_beam', 'frame', 'container_spreader', 'none', 'basket']);
const VALID_CRANES = new Set(['hook_only', 'mobile_telescopic', 'crawler', 'gantry']);
const VALID_SLINGS = new Set(['wire', 'chain', 'web', 'round_sling', 'grommet']);

export function parseLaunchQueryParams(search = '') {
  if (!search || typeof search !== 'string') return null;
  const qs = new URLSearchParams(search);
  const sample = qs.get('sample') || '';
  const fromTool = qs.get('fromTool') || '';
  const cargo = VALID_CARGOS.has(qs.get('cargo') || '') ? qs.get('cargo') : null;
  const beam = VALID_BEAMS.has(qs.get('beam') || '') ? qs.get('beam') : null;
  const crane = VALID_CRANES.has(qs.get('crane') || '') ? qs.get('crane') : null;
  const slingType = VALID_SLINGS.has(qs.get('slingType') || '') ? qs.get('slingType') : null;
  const num = (k, min, max) => {
    if (!qs.has(k)) return null;
    const v = Number(qs.get(k));
    return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : null;
  };
  const load = num('load', 0.5, 250);
  const L = num('L', 1, 30);
  const W = num('W', 0.6, 12);
  const H = num('H', 0.5, 12);
  const cogX = num('cogX', -8, 8);
  const cogZ = num('cogZ', -4, 4);
  if (!sample && !fromTool && !cargo && !beam && !crane && !slingType && load == null && L == null) return null;
  return { sample, fromTool, cargo, beam, crane, slingType, load, L, W, H, cogX, cogZ };
}

export function applyUrlLaunchParamsToSim({ search, state, hooks = {}, doc = typeof document !== 'undefined' ? document : null }) {
  const params = parseLaunchQueryParams(search);
  if (!params || !state) return null;

  if (params.cargo) {
    state.cargoType = params.cargo;
    state.oogHasCargo = params.cargo === 'flatrack';
    state.oogTarp = params.cargo === 'flatrack';
    if (params.cargo !== 'flatrack') {
      state.isoCode = params.cargo === 'iso40' ? '42G1' : (params.cargo === 'container' ? '22G1' : null);
    }
  }
  if (params.beam) {
    state.beamType = params.beam;
    if (params.beam === 'lifting_beam') {
      state.liftingBeamTopMode = 'direct_hook';
      state.liftingBeamBottomMode = 'cable';
    }
    if (params.beam === 'container_spreader') {
      state.stsAttachMode = 'direct';
      state.stsSizeFt = (params.L || state.L || 12) >= 10 ? 40 : 20;
    }
  }
  if (params.crane) state.craneType = params.crane;
  if (params.slingType) state.slingType = params.slingType;

  // Release startup Flat-Rack hardcoded overrides so beam & slings fit the chosen sample
  if (params.cargo && params.cargo !== 'flatrack' || params.beam || params.L != null) {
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

  const nextL = params.L ?? state.L;
  const nextW = params.W ?? state.W;
  const nextH = params.H ?? state.H;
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
  hooks.syncOogCargoUI?.(true);
  return params;
}
