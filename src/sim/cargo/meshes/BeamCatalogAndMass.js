// @purpose: Danh mục thanh dầm, cấu hình nhịp LP và đường kính ống tiêu chuẩn cho các loại ngáng
export function memberCatalog(state) {
    const type = state.beamType;
    if (type === 'container_spreader') return [
        { id: 'spreader_main', axis: 'x', nameKey: 'memMain' },
        { id: 'endPlus', axis: 'z', nameKey: 'memEndPos' },
        { id: 'endMinus', axis: 'z', nameKey: 'memEndNeg' }
    ];
    if (type === 'spreader') return [{ id: 'main', axis: 'x', nameKey: 'memTubular' }];
    if (type === 'lifting_beam') return [{ id: 'main', axis: 'x', nameKey: 'memMain' }];
    if (type === 'cascaded') return [
        { id: 'top', axis: 'x', nameKey: 'memTop' },
        { id: 'lowPlus', axis: 'z', nameKey: 'memLowPlus' },
        { id: 'lowMinus', axis: 'z', nameKey: 'memLowMinus' }
    ];
    if (type === 'modular_truss') return [
        { id: 'truss', axis: 'x', nameKey: 'memTruss' },
        { id: 'lowPlus', axis: 'z', nameKey: 'memLowPlus' },
        { id: 'lowMinus', axis: 'z', nameKey: 'memLowMinus' }
    ];
    if (type === 'frame') return [
        { id: 'railPos', axis: 'x', nameKey: 'memRailPos' },
        { id: 'railNeg', axis: 'x', nameKey: 'memRailNeg' },
        { id: 'endPos', axis: 'z', nameKey: 'memEndPos' },
        { id: 'endNeg', axis: 'z', nameKey: 'memEndNeg' }
    ];
    if (type === 'basket') return [
        { id: 'barPos', axis: 'z', nameKey: 'memBarPos' },
        { id: 'barNeg', axis: 'z', nameKey: 'memBarNeg' }
    ];
    if (type === 'inline4') return [
        { id: 'i4top', axis: 'x', nameKey: 'memTop', scale: 0.62 },
        { id: 'i4lowA', axis: 'x', nameKey: 'memLowPlus', scale: 0.28 },
        { id: 'i4lowB', axis: 'x', nameKey: 'memLowMinus', scale: 0.28 }
    ];
    if (type === 'inline8') return [
        { id: 'n8top', axis: 'x', nameKey: 'memTop', scale: 0.50 },
        { id: 'n8midP', axis: 'x', nameKey: 'memLowPlus', scale: 0.26 },
        { id: 'n8midM', axis: 'x', nameKey: 'memLowMinus', scale: 0.26 },
        { id: 'n8a', axis: 'x', nameKey: 'memLowPlus', scale: 0.14 },
        { id: 'n8b', axis: 'x', nameKey: 'memLowPlus', scale: 0.14 },
        { id: 'n8c', axis: 'x', nameKey: 'memLowMinus', scale: 0.14 },
        { id: 'n8d', axis: 'x', nameKey: 'memLowMinus', scale: 0.14 }
    ];
    if (type === 'spatial8') return [
        { id: 's8top', axis: 'x', nameKey: 'memTop', scale: 0.72 },
        { id: 's8midP', axis: 'z', nameKey: 'memLowPlus', scale: 0.70 },
        { id: 's8midM', axis: 'z', nameKey: 'memLowMinus', scale: 0.70 },
        { id: 's8a', axis: 'x', nameKey: 'memLowPlus', scale: 0.16 },
        { id: 's8b', axis: 'x', nameKey: 'memLowMinus', scale: 0.16 },
        { id: 's8c', axis: 'x', nameKey: 'memLowPlus', scale: 0.16 },
        { id: 's8d', axis: 'x', nameKey: 'memLowMinus', scale: 0.16 }
    ];
    return [];
}

export function memberStore(id, state) {
    if (!state.gear.members) state.gear.members = {};
    if (!state.gear.members[id]) state.gear.members[id] = { lengthM: null, aM: null, bM: null, swlT: null, massT: null };
    return state.gear.members[id];
}

export function memberSpec(id, deps) {
    const { THREE, state, spanBase } = deps;
    const cat = memberCatalog(state).find(m => m.id === id);
    if (!cat) return null;
    const base = spanBase();
    const rec = memberStore(id, state);
    const full = cat.axis === 'z' ? base.spanZ : base.spanX;
    const splayBar = cat.axis === 'z' && (state.beamType === 'cascaded' || state.beamType === 'modular_truss');
    const axisLen = cat.axis === 'z' ? Math.max(0.8, state.W) : Math.max(1.2, state.L);
    const designed = cat.scale != null ? Math.max(0.4, axisLen * cat.scale) : (splayBar ? Math.max(0.8, full * 0.58) : full);
    const length = Math.max(0.6, rec.lengthM != null ? rec.lengthM : designed);
    const lim = Math.max(0.08, length / 2 - 0.04);
    const a = THREE.MathUtils.clamp(rec.aM != null ? rec.aM : length / 2, -lim, lim);
    const b = THREE.MathUtils.clamp(rec.bM != null ? rec.bM : -length / 2, -lim, lim);
    return { id, axis: cat.axis, nameKey: cat.nameKey, length, a, b, rec };
}

export function getLPBoundingSpan(deps) {
    const { RIG, state, spanBase, resolveStsFitToCargo, isoTwistlockSpan } = deps;
    const base = spanBase();
    if (state.beamType === 'none') return base;
    if (state.beamType === 'inline4' || state.beamType === 'inline8' || state.beamType === 'spatial8') return base;
    const gap = (spec) => spec ? Math.max(0.4, Math.abs(spec.a - spec.b)) : 0;
    const specOf = (id) => memberSpec(id, deps);
    if (state.beamType === 'spreader') return { spanX: gap(specOf('main')), spanZ: base.spanZ };
    if (state.beamType === 'lifting_beam') {
        const mainGap = gap(specOf('main'));
        if (RIG && RIG.resolveHBeamCorners) {
            const hb = RIG.resolveHBeamCorners(mainGap, base.spanZ, state, state.liftingBeamBottomMode || 'cable');
            return { spanX: hb.spanX, spanZ: hb.spanZ };
        }
        return { spanX: mainGap, spanZ: base.spanZ };
    }
    if (state.beamType === 'cascaded' || state.beamType === 'modular_truss') {
        const top = specOf(state.beamType === 'modular_truss' ? 'truss' : 'top');
        const z = Math.max(gap(specOf('lowPlus')), gap(specOf('lowMinus')));
        return { spanX: gap(top), spanZ: z };
    }
    if (state.beamType === 'container_spreader') {
        const fit = typeof resolveStsFitToCargo === 'function'
            ? resolveStsFitToCargo()
            : isoTwistlockSpan(state.stsSizeFt || 40);
        return { spanX: fit.spanX || fit.iso?.spanX || 11.985, spanZ: fit.spanZ || fit.iso?.spanZ || 2.259 };
    }
    if (state.beamType === 'frame') {
        return {
            spanX: Math.max(gap(specOf('railPos')), gap(specOf('railNeg'))),
            spanZ: Math.max(gap(specOf('endPos')), gap(specOf('endNeg')))
        };
    }
    if (state.beamType === 'basket') {
        return { spanX: base.spanX, spanZ: Math.max(gap(specOf('barPos')), gap(specOf('barNeg'))) };
    }
    return base;
}

export function beamOuterDiameter(deps) {
    const { THREE, state } = deps;
    const d = state.gear && state.gear.beam ? state.gear.beam.depthM : 0.22;
    return THREE.MathUtils.clamp(d || 0.22, 0.08, 0.4);
}

export function memberDiameter(id, deps) {
    const { THREE, state } = deps;
    const rec = id && state.gear ? memberStore(id, state) : null;
    if (rec && rec.odMm != null) return THREE.MathUtils.clamp(rec.odMm, 80, 400) / 1000;
    return beamOuterDiameter(deps);
}
