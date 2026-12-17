// @purpose: Khử 100% rò rỉ trạng thái giữa các kịch bản/Seed nối tiếp khi đổi kiện hàng hoặc dầm (dọn measuredDeckTopY, transportSupportY, lowerSlingLength 0.22m & chữa lành mesh cache)
import { resolveIsoSpecFromState } from '../../../core/IsoContainerCatalog.js';
import { getProjectCargoContract } from '../../../core/PhysicsContractSchema.js';
import { restoreAllDentedMeshes } from '../../../rigging/DynamicMeshDentingEngine.js';

const CANONICAL_PROJECT_CARGO_DIMS = Object.freeze({
  crate: Object.freeze({ L: 5.80, W: 2.30, H: 2.40 }),
  wooden_crate: Object.freeze({ L: 5.80, W: 2.30, H: 2.40 }),
  pipe: Object.freeze({ L: 11.80, W: 2.20, H: 2.20 }),
  steel_pipe: Object.freeze({ L: 11.80, W: 2.20, H: 2.20 }),
  transformer: Object.freeze({ L: 5.40, W: 2.35, H: 2.75 }),
  car: Object.freeze({ L: 4.80, W: 1.95, H: 1.75 }),
  vessel: Object.freeze({ L: 6.00, W: 2.40, H: 2.50 }),
  pressure_vessel: Object.freeze({ L: 6.00, W: 2.40, H: 2.50 }),
  boat: Object.freeze({ L: 9.20, W: 2.85, H: 2.60 }),
  wind_nacelle: Object.freeze({ L: 7.40, W: 2.80, H: 3.00 }),
  excavator: Object.freeze({ L: 7.20, W: 2.60, H: 2.95 }),
  offshore_skid: Object.freeze({ L: 6.20, W: 2.40, H: 2.55 })
});

export function healCachedCargoVisual(visual, win = typeof window !== 'undefined' ? window : null) {
  if (!visual) return;
  restoreAllDentedMeshes(visual);
  win?.SafeLiftDestructionFx?.reset?.(visual);
  visual.visible = true;
}

/**
 * Ensures deterministic, zero-leak state transitions whenever `rebuildCargoAndRig` runs across
 * sequential scenarios/seeds without disturbing live user slider edits.
 */
export function sanitizeStateOnCargoRebuild({
  state,
  resetSymmetricLugs = false,
  activeCargoVisual = null,
  win = typeof window !== 'undefined' ? window : null
} = {}) {
  if (!state) return;
  if (activeCargoVisual && resetSymmetricLugs) healCachedCargoVisual(activeCargoVisual, win);
  if (!state.transportMode || state.transportMode === 'none') {
    state.transportSupportY = 0;
  }

  const isoSpec = resolveIsoSpecFromState(state);
  const cargoKey = `${state.cargoType || ''}|${isoSpec?.isoCode || state.isoCode || ''}`;
  const rigKey = `${cargoKey}|${state.beamType || ''}`;
  const cargoChanged = state._lastSanitizedCargoKey !== cargoKey;
  const rigChanged = state._lastSanitizedRigKey !== rigKey;

  if (!isoSpec) {
    state.measuredDeckTopY = undefined;
    state._openTopOverHeight = false;
    if (state.isoVariant && state.isoVariant !== 'default') state.isoVariant = 'default';
    if (state.stsTwinLift) state.stsTwinLift = false;

    const snap = state._prevCargoDimsSnapshot;
    const typeKey = String(state.cargoType || '').toLowerCase();
    const preset = CANONICAL_PROJECT_CARGO_DIMS[typeKey] || getProjectCargoContract(typeKey)?.dims || null;
    if (cargoChanged && snap && preset) {
      const stillAtPrevDims = Math.abs((Number(state.L) || 0) - snap.L) < 1e-3
        && Math.abs((Number(state.W) || 0) - snap.W) < 1e-3
        && Math.abs((Number(state.H) || 0) - snap.H) < 1e-3;
      if (stillAtPrevDims || (Number(state.H) || 0) < 0.9) {
        state.L = preset.L;
        state.W = preset.W;
        state.H = preset.H;
      }
    }
  }

  // Always clear stale 0.22m STS lowerSlingLength whenever beamType is NOT container_spreader (fixes Seed #21 after #17!)
  if (state.beamType !== 'container_spreader' && (state.lowerSlingLength === 0.22 || state._savedLowerSlingLen != null)) {
    state.lowerSlingLength = state._savedLowerSlingLen ?? null;
    state._savedLowerSlingLen = undefined;
    state.slingUserSet = false;
    if (Array.isArray(state.gear?.legs)) state.gear.legs.forEach((l) => { if (l) l.lengthM = null; });
    if (Array.isArray(state.gear?.uppers)) state.gear.uppers.forEach((u) => { if (u) u.lengthM = null; });
  }

  if (resetSymmetricLugs && (cargoChanged || rigChanged)) {
    state.customBeamLengthMode = false;
    if (state.gear?.beam) state.gear.beam.lengthM = null;
    if (state.gear?.members) {
      Object.values(state.gear.members).forEach((m) => {
        if (m) { m.lengthM = null; m.aM = null; m.bM = null; }
      });
    }
  }

  state._prevCargoDimsSnapshot = { key: cargoKey, L: Number(state.L) || 6.0, W: Number(state.W) || 2.4, H: Number(state.H) || 2.4 };
  state._lastSanitizedCargoKey = cargoKey;
  state._lastSanitizedRigKey = rigKey;
}
