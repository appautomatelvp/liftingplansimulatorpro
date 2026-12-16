// @purpose: Ước tính tự trọng kết cấu dầm (đọc 100% từ StsSuiteSpecs.js cho 6 dòng STS/OHF/HookBeam/Headblock) và phân rã tổng khối lượng bộ treo
import { memberCatalog, memberStore, memberSpec, memberDiameter } from './BeamCatalogAndMass.js';
import { isStsOhfActive } from '../../../core/OhfSpecs.js';
import { getStsEquipmentMassSummary, normalizeStsFleet } from '../../../core/sts/StsSuiteSpecs.js';
import { computeTrueSuspendedMassChain } from '../../../core/RealisticMassAndLoadChainPolicy.js';

function resolveStsStateMassKg(state) {
    const fleet = state?.stsFleetFamily
        ? normalizeStsFleet(state.stsFleetFamily)
        : (isStsOhfActive(state) ? 'ohf' : 'twin_sts');
    const mode = state?.stsIsoMode || (state?.stsTwinLift ? '2x20ft_cell' : `${state?.stsSizeFt || 40}ft`);
    const summary = getStsEquipmentMassSummary(fleet, mode, state?.stsIncludeHeadblock !== false);
    return summary.totalTareT * 1000;
}

export function estimateMemberStructuralMassKg(id, deps) {
    const { state } = deps;
    const rec = state?.gear ? memberStore(id, state) : null;
    if (rec && rec.massT != null && rec.massT > 0) return rec.massT * 1000;
    const spec = typeof deps?.getRigSpec === 'function' ? memberSpec(id, deps) : null;
    const len = spec ? spec.length : 3.5;
    const type = state.beamType;
    if (type === 'spreader') {
        const od = memberDiameter(id, deps);
        const wall = Math.max(0.008, od * 0.052);
        const area = Math.PI * (od * od - Math.pow(od - 2 * wall, 2)) * 0.25;
        return Math.max(45, area * len * 7850 + 82);
    }
    if (type === 'lifting_beam') return Math.max(120, (98 + 20 * len) * len + 65);
    if (type === 'container_spreader') {
        if (id === 'spreader_main') return resolveStsStateMassKg(state);
        return 0;
    }
    if (type === 'modular_truss' && id === 'truss') return Math.max(160, 88 * len + 110);
    if (type === 'frame') return Math.max(85, 62 * len + 35);
    if (type === 'basket') return Math.max(70, 54 * len + 28);
    const od = memberDiameter(id, deps);
    const wall = Math.max(0.007, od * 0.058);
    const area = Math.PI * (od * od - Math.pow(od - 2 * wall, 2)) * 0.25;
    return Math.max(40, area * len * 7850 + 48);
}

export function markMassBreakdownDirty(phy) {
    if (!phy) return;
    phy._massBreakdownDirty = true;
    phy._massBreakdownCache = null;
}

export function computeRiggingMassBreakdown(deps) {
    const { state, phy, jointLinks, effectiveSlingType, CAE } = deps;
    if (phy._massBreakdownDirty === false && phy._massBreakdownCache) return phy._massBreakdownCache;

    const slingMassKg = (item, lenM) => {
        if (item && item.massKg != null && item.massKg > 0) return item.massKg;
        const look = typeof effectiveSlingType === 'function'
            ? effectiveSlingType(item) : (state.slingType || (item && item.slingType) || 'wire');
        const parts = Math.max(1, Math.min(4, (item && item.parts) || 1));
        const d = Math.max(8, (item && item.diaMm) || (look === 'web' || look === 'round_sling' ? 60 : 20));
        const L = Math.max(0.4, lenM || 2.5);
        const swl = (item && item.swlT) || state.wllPerLeg || 15.0;
        const grade = (item && item.grade) || '';
        const getSpec = (CAE && CAE.getSlingPhysicalSpec)
            || (typeof window !== 'undefined' && window.CAE && window.CAE.getSlingPhysicalSpec);
        if (getSpec) {
            const spec = getSpec(look, swl, d, grade);
            if (spec && typeof spec.computeMassKg === 'function') return spec.computeMassKg(L, parts);
        }
        let baseKg = 0;
        if (look === 'chain') baseKg = 0.022 * d * d * L + 1.8;
        else if (look === 'web') baseKg = 0.018 * d * L + 0.9;
        else if (look === 'round_sling') baseKg = 0.016 * d * L + 1.1;
        else if (look === 'grommet') baseKg = 0.0072 * d * d * L + 2.8;
        else if (look === 'hmpe') baseKg = 0.0008 * d * d * L + 0.8;
        else baseKg = 0.0041 * d * d * L + 2.2;
        return baseKg * parts;
    };

    const shackleMassKg = (shRec, swlFallback) => {
        if (shRec && shRec.massKg != null && shRec.massKg > 0) return shRec.massKg;
        const swl = Math.max(2, (shRec && shRec.swlT) || swlFallback || state.wllPerLeg || 12);
        return 0.45 + 0.24 * Math.pow(swl, 1.18);
    };

    let beamMassKg = 0;
    if (state.beamType !== 'none') {
        if (state.beamType === 'container_spreader') {
            beamMassKg = resolveStsStateMassKg(state);
        } else if (state.gear && state.gear.beam && state.gear.beam.massT != null && state.gear.beam.massT > 0) {
            beamMassKg = state.gear.beam.massT * 1000;
        } else {
            const cat = memberCatalog(state);
            beamMassKg = cat.length ? cat.reduce((s, m) => s + estimateMemberStructuralMassKg(m.id, deps), 0) : 450;
        }
    }

    let slingsKg = 0;
    const cables = phy.cables || [];
    if (cables.length) {
        cables.forEach(c => {
            if (c.role === 'leg') {
                slingsKg += slingMassKg(state.gear && state.gear.legs ? state.gear.legs[c.index] : null, c.L0 || state.slingLength);
            } else if (c.role === 'upper') {
                slingsKg += slingMassKg(state.gear && state.gear.uppers ? state.gear.uppers[c.index] : null, c.L0 || state.slingLength);
            } else if (c.role === 'hanger' || c.role === 'extra') {
                const rec = c.role === 'extra' && state.gear && state.gear.extraCables ? state.gear.extraCables[c.index] : null;
                slingsKg += slingMassKg(rec, c.L0 || 1.2);
            }
        });
    } else {
        const nLegs = state.lugs ? state.lugs.length : 4;
        for (let i = 0; i < nLegs; i++) {
            slingsKg += slingMassKg(state.gear && state.gear.legs ? state.gear.legs[i] : null, state.slingLength);
        }
        if (state.beamType !== 'none') {
            const nUp = (state.beamType === 'frame' || state.beamType === 'container_spreader' || state.beamType === 'basket') ? 4 : 2;
            for (let i = 0; i < nUp; i++) {
                slingsKg += slingMassKg(state.gear && state.gear.uppers ? state.gear.uppers[i] : null, state.slingLength);
            }
        }
    }

    let shacklesKg = 4.2;
    const nLugs = state.lugs ? state.lugs.length : 4;
    for (let i = 0; i < nLugs; i++) {
        shacklesKg += shackleMassKg(state.gear && state.gear.shackles ? state.gear.shackles[i] : null, state.wllPerLeg);
    }
    const jointCount = jointLinks ? jointLinks.length : 0;
    for (let j = 0; j < jointCount; j++) {
        const link = jointLinks[j] && jointLinks[j].userData ? jointLinks[j].userData.jointLink : null;
        shacklesKg += shackleMassKg(null, link && link.role === 'upper' ? state.wllPerLeg * 1.8 : state.wllPerLeg);
    }

    let turnbucklesKg = 0;
    for (let i = 0; i < nLugs; i++) {
        if (Math.abs((state.legDeltaL && state.legDeltaL[i]) || 0) > 0.004) {
            turnbucklesKg += 6.5 + 0.35 * (state.wllPerLeg || 15);
        }
    }

    const hookBlockSelfKg = (state.gear && state.gear.hook && state.gear.hook.massKg != null) ? state.gear.hook.massKg : 380;
    const hoistLineKg = 4 * 1.65 * Math.max(2.0, 22.0 - (phy.hookPos ? phy.hookPos.y : 8.5));
    const chainSync = computeTrueSuspendedMassChain({
        ...state, cargoMassKg: (Number(state.weight) || 22) * 1000,
        slingsMassKg: slingsKg, shacklesMassKg: shacklesKg, gear: state.gear
    });
    const beamMassT = beamMassKg / 1000;
    const slingsMassT = slingsKg / 1000;
    const shacklesMassT = shacklesKg / 1000;
    const turnbucklesMassT = turnbucklesKg / 1000;
    const oogSkidLashingT = chainSync.oogSkidLashingKg / 1000;
    const hookBlockT = (hookBlockSelfKg + hoistLineKg) / 1000;
    const belowHookRiggingT = beamMassT + slingsMassT + shacklesMassT + turnbucklesMassT + oogSkidLashingT;
    const grossHookLoadT = state.weight + belowHookRiggingT;
    const grossCraneLoadT = grossHookLoadT + hookBlockT;

    phy.massBreakdown = {
        cargoNetT: state.weight, beamMassT, slingsMassT, shacklesMassT, turnbucklesMassT,
        oogSkidLashingT, hookBlockT, belowHookRiggingT, grossHookLoadT, grossCraneLoadT
    };
    phy.gearWeight = belowHookRiggingT;
    phy._massBreakdownCache = phy.massBreakdown;
    phy._massBreakdownDirty = false;
    return phy.massBreakdown;
}
