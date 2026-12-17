// @purpose: Danh mục thanh dầm, cấu hình nhịp LP, đường kính ống, tự động khớp chiều dài dầm ngáng và từ điển dự phòng cho bộ ngáng
import { resolveIsoSpecFromState } from '../../../core/IsoContainerCatalog.js';
import { resolveAutoSpreaderBeamLength } from '../../../core/AutoBeamLengthPolicy.js';
export const I18N_FALLBACK = {
    vi: {
        hudHook: 'Tải Móc', hudHookUtil: '% SWL Móc', hudGross: 'Tổng Tải', hudRig: 'Bộ Treo',
        hudBeta: 'Góc β', hudTf: 'Hệ số TF', hudLeg: '% SWL Cáp', hudMbl: 'MBL Min',
        hudRadius: 'Bán kính R', hudCog: 'Lệch CoG', hudTilt: 'Nghiêng', hudClear: 'Cách Sàn', hudSpan: 'Nhịp dầm',
        gearAuto: 'Theo thông số chung', gearCut: 'Cắt cáp', gearRepair: 'Nối lại', gearClear: 'Bỏ chọn',
        cutTool: 'Cắt',
        cutToolTitle: 'Kéo cắt cáp: bật rồi bấm vào cáp/xích để cắt đúng chỗ',
        memLen: 'Chiều dài làm việc', pickA: 'Điểm bắt cáp A (từ tâm)', pickB: 'Điểm bắt cáp B (từ tâm)',
        memSwl: 'SWL thanh', memMass: 'Tự trọng thanh', beamSwl: 'SWL cả bộ dầm', beamSf: 'Hệ số an toàn SF',
        autoVal: 'Tự động', mixedVal: 'Khác nhau',
        memTop: 'Dầm ngáng trên', memLowPlus: 'Dầm ngáng dưới +X', memLowMinus: 'Dầm ngáng dưới −X',
        memTubular: 'Ngáng ống Modulift', memMain: 'Dầm nâng chữ H', memRailPos: 'Thanh dọc +Z', memRailNeg: 'Thanh dọc −Z',
        memEndPos: 'Thanh đầu +X', memEndNeg: 'Thanh đầu −X', memBarPos: 'Dầm vòng +X', memBarNeg: 'Dầm vòng −X', memTruss: 'Dầm giàn trên',
        gearBeam: 'Bộ dầm ngáng', gearHook: 'Móc cẩu', gearAsm: 'SWL bộ dầm'
    },
    en: {
        hudHook: 'Hook Load', hudHookUtil: '% Hook SWL', hudGross: 'Gross Load', hudRig: 'Rigging',
        hudBeta: 'Angle β', hudTf: 'TF Factor', hudLeg: '% Leg SWL', hudMbl: 'MBL Min',
        hudRadius: 'Radius R', hudCog: 'CoG Off', hudTilt: 'Tilt', hudClear: 'Clearance', hudSpan: 'Span',
        gearAuto: 'Use global', gearCut: 'Cut sling', gearRepair: 'Reeve', gearClear: 'Clear',
        cutTool: 'Cut',
        cutToolTitle: 'Cable scissors: turn on, then click a rope/chain to cut at that point',
        memLen: 'Working length', pickA: 'Pick point A from centre', pickB: 'Pick point B from centre',
        memSwl: 'Member SWL', memMass: 'Member self-weight', beamSwl: 'Assembly SWL', beamSf: 'Factor of safety',
        autoVal: 'Automatic', mixedVal: 'Mixed',
        memTop: 'Upper spreader beam', memLowPlus: 'Lower spreader +X', memLowMinus: 'Lower spreader −X',
        memTubular: 'Modulift tubular strut', memMain: 'H-section lifting beam', memRailPos: 'Longitudinal +Z', memRailNeg: 'Longitudinal −Z',
        memEndPos: 'End beam +X', memEndNeg: 'End beam −X', memBarPos: 'Basket beam +X', memBarNeg: 'Basket beam −X', memTruss: 'Upper truss beam',
        gearBeam: 'Spreader assembly', gearHook: 'Hook', gearAsm: 'Assembly SWL'
    }
};

const EMPTY_MEMBER_CATALOG = Object.freeze([]);
const STATIC_MEMBER_CATALOGS = Object.freeze({
    container_spreader: Object.freeze([
        Object.freeze({ id: 'spreader_main', axis: 'x', nameKey: 'memMain' }),
        Object.freeze({ id: 'endPlus', axis: 'z', nameKey: 'memEndPos' }),
        Object.freeze({ id: 'endMinus', axis: 'z', nameKey: 'memEndNeg' })
    ]),
    spreader: Object.freeze([Object.freeze({ id: 'main', axis: 'x', nameKey: 'memTubular' })]),
    lifting_beam: Object.freeze([Object.freeze({ id: 'main', axis: 'x', nameKey: 'memMain' })]),
    cascaded: Object.freeze([
        Object.freeze({ id: 'top', axis: 'x', nameKey: 'memTop' }),
        Object.freeze({ id: 'lowPlus', axis: 'z', nameKey: 'memLowPlus' }),
        Object.freeze({ id: 'lowMinus', axis: 'z', nameKey: 'memLowMinus' })
    ]),
    modular_truss: Object.freeze([
        Object.freeze({ id: 'truss', axis: 'x', nameKey: 'memTruss' }),
        Object.freeze({ id: 'lowPlus', axis: 'z', nameKey: 'memLowPlus' }),
        Object.freeze({ id: 'lowMinus', axis: 'z', nameKey: 'memLowMinus' })
    ]),
    frame: Object.freeze([
        Object.freeze({ id: 'railPos', axis: 'x', nameKey: 'memRailPos' }),
        Object.freeze({ id: 'railNeg', axis: 'x', nameKey: 'memRailNeg' }),
        Object.freeze({ id: 'endPos', axis: 'z', nameKey: 'memEndPos' }),
        Object.freeze({ id: 'endNeg', axis: 'z', nameKey: 'memEndNeg' })
    ]),
    basket: Object.freeze([
        Object.freeze({ id: 'barPos', axis: 'z', nameKey: 'memBarPos' }),
        Object.freeze({ id: 'barNeg', axis: 'z', nameKey: 'memBarNeg' })
    ]),
    inline4: Object.freeze([
        Object.freeze({ id: 'i4top', axis: 'x', nameKey: 'memTop', scale: 0.62 }),
        Object.freeze({ id: 'i4lowA', axis: 'x', nameKey: 'memLowPlus', scale: 0.28 }),
        Object.freeze({ id: 'i4lowB', axis: 'x', nameKey: 'memLowMinus', scale: 0.28 })
    ]),
    inline8: Object.freeze([
        Object.freeze({ id: 'n8top', axis: 'x', nameKey: 'memTop', scale: 0.50 }),
        Object.freeze({ id: 'n8midP', axis: 'x', nameKey: 'memLowPlus', scale: 0.26 }),
        Object.freeze({ id: 'n8midM', axis: 'x', nameKey: 'memLowMinus', scale: 0.26 }),
        Object.freeze({ id: 'n8a', axis: 'x', nameKey: 'memLowPlus', scale: 0.14 }),
        Object.freeze({ id: 'n8b', axis: 'x', nameKey: 'memLowPlus', scale: 0.14 }),
        Object.freeze({ id: 'n8c', axis: 'x', nameKey: 'memLowMinus', scale: 0.14 }),
        Object.freeze({ id: 'n8d', axis: 'x', nameKey: 'memLowMinus', scale: 0.14 })
    ]),
    spatial8: Object.freeze([
        Object.freeze({ id: 's8top', axis: 'x', nameKey: 'memTop', scale: 0.72 }),
        Object.freeze({ id: 's8midP', axis: 'z', nameKey: 'memLowPlus', scale: 0.70 }),
        Object.freeze({ id: 's8midM', axis: 'z', nameKey: 'memLowMinus', scale: 0.70 }),
        Object.freeze({ id: 's8a', axis: 'x', nameKey: 'memLowPlus', scale: 0.16 }),
        Object.freeze({ id: 's8b', axis: 'x', nameKey: 'memLowMinus', scale: 0.16 }),
        Object.freeze({ id: 's8c', axis: 'x', nameKey: 'memLowPlus', scale: 0.16 }),
        Object.freeze({ id: 's8d', axis: 'x', nameKey: 'memLowMinus', scale: 0.16 })
    ])
});
const _specCache = new WeakMap();

export function memberCatalog(state) {
    return STATIC_MEMBER_CATALOGS[state?.beamType] || EMPTY_MEMBER_CATALOG;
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
    const stamp = `${state.beamType}|${state.L}|${state.W}|${state.H}|${state.isoCode || ''}|${state.oogHasCargo}|${state.oogCargoW || 0}|${base.spanX}|${base.spanZ}|${state.gear?.beam?.lengthM ?? ''}|${rec.lengthM ?? ''}|${rec.aM ?? ''}|${rec.bM ?? ''}`;
    let byId = _specCache.get(state);
    if (!byId) { byId = new Map(); _specCache.set(state, byId); }
    const cached = byId.get(id);
    if (cached && cached.stamp === stamp && cached.spec.rec === rec) return cached.spec;
    const full = cat.axis === 'z' ? base.spanZ : base.spanX;
    const splayBar = cat.axis === 'z' && (state.beamType === 'cascaded' || state.beamType === 'modular_truss');
    const isBasketBar = cat.axis === 'z' && state.beamType === 'basket';
    const axisLen = cat.axis === 'z' ? Math.max(0.8, state.W) : Math.max(1.2, state.L);
    const basketClearW = isBasketBar
        ? Math.max(full, (state.W || 2.4) + 0.42, (state.oogHasCargo !== false ? (state.oogCargoW || 0) + 0.36 : 0))
        : full;
    let designed = cat.scale != null
        ? Math.max(0.4, axisLen * cat.scale)
        : (splayBar ? Math.max(0.8, full * 0.58) : basketClearW);
    if (cat.id === 'main' && (state.beamType === 'spreader' || state.beamType === 'lifting_beam')) {
        const isoSpec = resolveIsoSpecFromState(state);
        if (!isoSpec && !(state.gear?.beam?.lengthM != null && state.gear.beam.lengthM > 0.4)) {
            designed = resolveAutoSpreaderBeamLength({
                cargoL: state.L,
                spanX: base.spanX,
                isoSpec: null,
                beamType: state.beamType
            });
        }
    }
    const length = Math.max(0.6, rec.lengthM != null ? rec.lengthM : designed);
    const lim = Math.max(0.08, length / 2 - 0.04);
    const a = THREE.MathUtils.clamp(rec.aM != null ? rec.aM : length / 2, -lim, lim);
    const b = THREE.MathUtils.clamp(rec.bM != null ? rec.bM : -length / 2, -lim, lim);
    const spec = { id, axis: cat.axis, nameKey: cat.nameKey, length, a, b, rec };
    byId.set(id, { stamp, spec });
    return spec;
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
