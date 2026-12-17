// @purpose: Tự động chọn cỡ WLL/đường kính cáp/dầm/ma ní theo tải trọng và xả kéo giãn dư khi khởi nâng

import {
    hasExplicitCableLength,
    cascadedSubBeamHalfSpan
} from './LiftPointAnchorsAndSpecs.js';
import {
    ensureSafeRatedSwlT,
    solveMarketRiggingDimensions,
    solveMarketShackleSpec
} from '../../../core/PortSlingLengthOptimizer.js';

export function effectiveSlingType(item, state) {
    if (item && item.slingType) return item.slingType;
    return state.slingType || (item && item.slingType) || 'wire';
}

export function legRestLength(i, spec, deps) {
    const { state, isStsDirectAttach } = deps;
    const item = state.gear && state.gear.legs && state.gear.legs[i];
    const custom = hasExplicitCableLength(item, 'leg', state) ? item.lengthM : null;
    const delta = (state.legDeltaL && state.legDeltaL[i]) || 0;
    const floor = (typeof isStsDirectAttach === 'function' && isStsDirectAttach()) ? 0.04 : 0.35;
    if (custom != null) return Math.max(floor, custom + delta);
    if (state.lowerSlingLength != null) return Math.max(floor, state.lowerSlingLength + delta);
    const base = spec ? spec.lower : 2.8;
    return Math.max(floor, base + delta);
}

export function autoSlingWll(rec, fallback, state) {
    if (!rec) return fallback || 10;
    const parts = Math.max(1, Math.min(4, rec.parts || 1));
    const type = effectiveSlingType(rec, state);
    const d = rec.diaMm || (type === 'web' ? 60 : (type === 'chain' ? 16 : 22));
    let singleWll = 0;
    if (type === 'chain') {
        const factor = (rec.grade === 'g100') ? 0.040 : 0.032;
        singleWll = factor * d * d;
    } else if (type === 'web') {
        singleWll = Math.max(0.5, d / 30);
    } else if (type === 'round_sling') {
        singleWll = (rec.grade === 'hmpe') ? (d * d / 120) : Math.max(0.5, d / 28);
    } else if (type === 'grommet') {
        singleWll = 1.8 * (0.0163 * d * d);
    } else {
        singleWll = 0.0163 * d * d;
    }
    return Math.max(0.2, Number((singleWll * parts).toFixed(2)));
}

/** Round up to an even positive integer (tonnes / mm) for readable field ratings. */
export function evenTon(x, lo = 2) {
    return Math.ceil(Math.max(lo, Number(x) || lo) / 2) * 2;
}

export function evenMm(x, lo = 8) {
    return evenTon(x, lo);
}

/** Design SF: chain = 4, synthetic web/round = 7, wire/grommet = 5 (reference mechanics). */
export function slingSafetyFactor(type) {
    const t = String(type || 'wire').toLowerCase();
    if (t === 'chain') return 4;
    if (t === 'web' || t === 'round_sling' || t === 'round') return 7;
    return 5;
}

/**
 * Auto-size WLL / diameter / beam / shackle / hook from cargo weight.
 * Sizes for worst pull in the 40–55° working band (β = 40° → highest tension).
 */
export function autoSizeGearForLoad(weightT, opts, deps) {
    const { state, RIG, CAE, getHitchFactor, activeUpperIndexes } = deps;
    const o = opts || {};
    const W = Math.max(2, Number(weightT != null ? weightT : state.weight) || 22);
    const margin = o.margin != null ? o.margin : 1.25;
    const betaWorstDeg = o.betaWorstDeg != null ? o.betaWorstDeg : 40;
    const hitchRaw = (RIG && RIG.getHitchFactor)
        ? RIG.getHitchFactor(state)
        : ((typeof getHitchFactor === 'function') ? getHitchFactor(state) : 1.0);
    const hitch = Math.max(0.5, Number(hitchRaw) || 1.0);
    const nUpper = Math.max(1, (typeof activeUpperIndexes === 'function' ? activeUpperIndexes().length : 2) || 2);
    const nLegs = Math.max(1, (state.lugs && state.lugs.length) || 4);
    const sinB = Math.max(0.20, Math.sin(betaWorstDeg * Math.PI / 180));

    const Tupper = (W / nUpper) / sinB;
    const Tleg = (state.beamType === 'none')
        ? (W / nLegs) / sinB
        : (W / nLegs);

    const minDefaultSwl = o.allowSmallSwl ? 2 : 12;
    const upperMargin = state.beamType === 'basket' ? Math.max(margin, 1.55) : margin;
    const wllLegRaw = evenTon((Tleg * margin) / hitch, 2);
    const wllUpperRaw = evenTon((Tupper * upperMargin) / hitch, 2);
    const safeLegSwl = ensureSafeRatedSwlT({
        suspendedWeightT: W, legCount: nLegs, angleDeg: state.beamType === 'none' ? 52 : 88, minFloorSwlT: minDefaultSwl
    });
    const safeUpperSwl = ensureSafeRatedSwlT({
        suspendedWeightT: W * 1.06, legCount: nUpper, angleDeg: 50, minFloorSwlT: o.allowSmallSwl ? minDefaultSwl : 25
    });
    const wllLeg = o.useDefaultPresetSwl ? safeLegSwl : Math.max(safeLegSwl, wllLegRaw);
    const wllUpper = o.useDefaultPresetSwl ? safeUpperSwl : Math.max(safeUpperSwl, wllUpperRaw);

    const nHanger = (state.beamType === 'cascaded' || state.beamType === 'modular_truss') ? 4
        : ((state.beamType === 'inline4' || state.beamType === 'inline8' || state.beamType === 'spatial8') ? 2 : 2);
    const halfZH = cascadedSubBeamHalfSpan(deps);
    const hangerLM = Math.max(halfZH + 0.5, state.hangerSlingLength || 2);
    const cosHanger = Math.max(0.30, Math.sqrt(Math.max(0.05, 1 - Math.pow(halfZH / hangerLM, 2))));
    const Thanger = (W / Math.max(1, nHanger)) / cosHanger;
    const wllHangerRaw = evenTon((Thanger * margin) / hitch, 2);
    const wllHanger = Math.max(minDefaultSwl, wllHangerRaw);
    const wllBeam = evenTon(W * margin, 4);
    const shackleSpec = solveMarketShackleSpec(Math.max(wllLeg, wllUpper, wllHanger));
    const wllShackle = shackleSpec.swlT;
    const wllHook = evenTon(W * margin * 1.25, 8);

    const globalType = state.slingType || 'wire';
    const paint = (rec, wllT, fallbackType) => {
        if (!rec) return;
        const type = effectiveSlingType(rec, state) || fallbackType || globalType;
        const mkt = solveMarketRiggingDimensions({ slingType: type, swlT: wllT, grade: rec.grade || '', parts: rec.parts || 1 });
        rec.swlT = wllT;
        rec.sf = mkt.sf;
        rec.mblT = mkt.mblT;
        rec.diaMm = mkt.diaMm;
        rec._manualDiaOverride = false;
    };

    if (state.gear) {
        (state.gear.legs || []).forEach(l => paint(l, wllLeg, globalType));
        (state.gear.uppers || []).forEach(u => paint(u, wllUpper, globalType));
        (state.gear.hangers || []).forEach(h => paint(h, wllHanger, globalType));
        if (state.gear.beam) {
            state.gear.beam.swlT = wllBeam;
            state.gear.beam.sf = state.gear.beam.sf || 4;
            state.gear.beam.mblT = evenTon(wllBeam * (state.gear.beam.sf || 4));
        }
        (state.gear.shackles || []).forEach(s => {
            if (!s) return;
            s.swlT = shackleSpec.swlT;
            s.pinMm = shackleSpec.pinMm;
            s.jawMm = shackleSpec.jawMm;
            s.massKg = shackleSpec.massKg;
            s.sf = 6;
            s.mblT = shackleSpec.mblT;
        });
        if (state.gear.hook) {
            state.gear.hook.swlT = wllHook;
            state.gear.hook.sf = state.gear.hook.sf || 4;
            state.gear.hook.mblT = evenTon(wllHook * (state.gear.hook.sf || 4));
        }
    }

    state.wllPerLeg = wllLeg;
    const sampleDia = (state.gear && state.gear.legs && state.gear.legs[0] && state.gear.legs[0].diaMm)
        || (state.gear && state.gear.uppers && state.gear.uppers[0] && state.gear.uppers[0].diaMm);
    if (sampleDia) state.slingDiaMm = sampleDia;

    const inpWll = document.getElementById('inp-wll');
    const numWll = document.getElementById('num-wll');
    const vWll = document.getElementById('v-wll');
    if (inpWll) inpWll.value = wllLeg;
    if (numWll) numWll.value = wllLeg;
    if (vWll) vWll.textContent = String(wllLeg);

    return {
        weightT: W, betaWorstDeg, hitch, margin,
        Tupper, Tleg, wllLeg, wllUpper, wllBeam, wllShackle, wllHook
    };
}

export function relieveCableOverstretch(opts, deps) {
    const { state, phy, attachWorld, cableIsBroken, gearCableRecord } = deps;
    const o = opts || {};
    if (typeof attachWorld !== 'function' || !phy.cables) return;
    const keepStretch = o.keepStretch != null
        ? o.keepStretch
        : Math.min(0.02, Math.max(0.008, o.margin != null ? o.margin : 0.012));
    const trigger = o.trigger != null ? o.trigger : 0.035;
    (phy.cables || []).forEach(c => {
        if (!c || (typeof cableIsBroken === 'function' && cableIsBroken(c))) return;
        if (o.rising && c.role === 'upper') return;
        const span = attachWorld(c.a).distanceTo(attachWorld(c.b));
        if (!(span > 0.05)) return;
        const L0 = c.L0 || 0;
        if (span - L0 <= trigger) return;
        const need = Math.max(L0, span - keepStretch);
        if (need <= L0 + 1e-4) return;
        c.L0 = need;
        c.designL0 = need;
        c.slack = false;
        if (state.heldCableL0) {
            if (!state.heldCableL0[c.role]) state.heldCableL0[c.role] = [];
            state.heldCableL0[c.role][c.index] = need;
        }
        const rec = (typeof gearCableRecord === 'function') ? gearCableRecord(c) : null;
        if (rec && (rec.userSet || state.holdCableLength || o.persistToState)) {
            rec.lengthM = need;
            if (o.persistToState) rec.userSet = true;
        }
        if (o.persistToState && c.role === 'upper') {
            state.upperSlingLength = Math.max(Number(state.upperSlingLength) || 0, need);
        }
    });
}
