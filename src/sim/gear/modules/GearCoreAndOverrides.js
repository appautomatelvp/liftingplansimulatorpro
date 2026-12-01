// @purpose: Khởi tạo trạng thái thiết bị nâng (freshGear), tra cứu bản ghi, nhãn phân cấp & reset khóa chiều dài dầm/cáp
export function createGearRuntimeState() {
    return {
        cutHoverKey: null,
        cutHoverMarker: null,
        ctrlPickActive: false,
        ctrlPickPointer: { x: 0, y: 0 },
        gearMarquee: null,
        marqueeSelect: null,
        pendingCtrlSelect: null
    };
}

export function freshGear() {
    return {
        selection: [],
        legs: [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ lengthM: null, swlT: 16, diaMm: 22, massKg: null, sf: 5, mblT: 80, grade: null, broken: false, slingType: null, parts: 1 })),
        uppers: [0, 1, 2, 3].map(() => ({ lengthM: null, swlT: 26, diaMm: 26, massKg: null, sf: 5, mblT: 130, grade: null, broken: false, slingType: null, parts: 1 })),
        hangers: [0, 1, 2, 3, 4, 5].map(() => ({ lengthM: null, swlT: 16, diaMm: 22, massKg: null, sf: 5, mblT: 80, grade: null, broken: false, slingType: null, parts: 1 })),
        shackles: [0, 1, 2, 3].map(() => ({ swlT: 26, massKg: null, pinMm: 38, jawMm: 54, sf: 6, mblT: 156 })),
        beam: { swlT: 32, massT: null, lengthM: null, widthM: null, depthM: 0.24, sf: 4, mblT: 128 },
        hook: { swlT: 40, massKg: 380, sf: 4, mblT: 160 },
        members: {},
        extraCables: []
    };
}

export function gearIsSelected(kind, role, index, state) {
    return state.gear.selection.some(s => s.kind === kind && (kind !== 'sling' || s.role === role) && s.index === index);
}

export function gearIsCtrlHover(kind, role, index, state) {
    const h = state.gear && state.gear.ctrlHover;
    if (!h || h.kind !== kind) return false;
    if (kind === 'sling') return h.role === role && (h.index || 0) === (index || 0);
    if (kind === 'member') return h.memberId === role;
    return (h.index || 0) === (index || 0);
}

export function gearRecord(sel, deps) {
    const { state, memberStore } = deps;
    if (sel.kind === 'sling' && sel.role === 'extra') return (state.gear.extraCables || [])[sel.index] || null;
    if (sel.kind === 'sling' && sel.role === 'upper') return (state.gear.uppers || [])[sel.index] || null;
    if (sel.kind === 'sling' && sel.role === 'hanger') return (state.gear.hangers || [])[sel.index] || null;
    if (sel.kind === 'sling') return (state.gear.legs || [])[sel.index] || null;
    if (sel.kind === 'shackle') return state.gear.shackles[sel.index];
    if (sel.kind === 'member') return memberStore(sel.memberId);
    if (sel.kind === 'beam') return state.gear.beam;
    if (sel.kind === 'cargo') {
        if (!state.gear.cargo) state.gear.cargo = {};
        Object.assign(state.gear.cargo, {
            L: state.L, W: state.W, H: state.H, weight: state.weight,
            cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ,
            tareT: state.tareT != null ? state.tareT : null
        });
        return state.gear.cargo;
    }
    return state.gear.hook;
}

export function gearItemLabel(s, deps) {
    const { L, bi, RIG, state, phy, memberSpec } = deps;
    if (!s) return L('Item', 'Thiết bị');
    if (s.kind === 'member') {
        const spec = memberSpec(s.memberId);
        return spec ? bi(spec.nameKey) : bi('gearBeam');
    }
    const hier = (RIG && RIG.resolveCableLabel && (s.kind === 'sling' || s.kind === 'shackle'))
        ? RIG.resolveCableLabel(s.kind === 'shackle' ? 'leg' : (s.role || 'leg'), s.index || 0, state, phy)
        : `LP${(s.index || 0) + 1}`;
    if (s.kind === 'sling' && s.role === 'extra') return L(`Extra rope ${hier}`, `Cáp thêm ${hier}`);
    if (s.kind === 'sling' && s.role === 'upper') return L(`Upper sling ${hier}`, `Cáp treo ${hier}`);
    if (s.kind === 'sling' && s.role === 'hanger') return L(`Hanger ${hier}`, `Cáp treo ${hier}`);
    if (s.kind === 'sling') return L(`Sling leg ${hier}`, `Cáp nhánh ${hier}`);
    if (s.kind === 'shackle') return L(`Shackle ${hier}`, `Ma ní ${hier}`);
    if (s.kind === 'beam') return bi('gearBeam');
    if (s.kind === 'cargo') return L('Cargo / Load', 'Kiện hàng');
    if (s.kind === 'hook') return bi('gearHook');
    return L('Item', 'Thiết bị');
}

export function gearTitle(deps) {
    const { state, L } = deps;
    const sel = state.gear.selection;
    if (!sel.length) return L('Gear data', 'Thông số thiết bị');
    if (sel.length === 1) return gearItemLabel(sel[0], deps);
    return L(`${sel.length} selected parts`, `${sel.length} thiết bị đã chọn`);
}

export function gearItemKey(s) {
    return `${s.kind}|${s.role || ''}|${s.index}|${s.memberId || ''}`;
}

export function mainMemberId(deps) {
    const { state, memberCatalog } = deps;
    if (state.beamType === 'spreader' || state.beamType === 'lifting_beam') return 'main';
    if (state.beamType === 'modular_truss') return 'truss';
    if (state.beamType === 'cascaded') return 'top';
    if (state.beamType === 'inline4') return 'i4top';
    if (state.beamType === 'inline8') return 'n8top';
    if (state.beamType === 'spatial8') return 's8top';
    const cat = memberCatalog();
    const along = cat.find(m => m.axis === 'x');
    return along ? along.id : (cat[0] ? cat[0].id : null);
}

export function subMemberIds(deps) {
    const { memberCatalog } = deps;
    return ['lowPlus', 'lowMinus', 'barPos', 'barNeg'].filter(id => memberCatalog().some(m => m.id === id));
}

export function releaseBeamLengthOverrides(state) {
    state.customBeamLengthMode = false;
    state.holdCableLength = false;
    state.heldCableL0 = null;
    if (state.gear && state.gear.beam) {
        state.gear.beam.lengthM = null;
        state.gear.beam.widthM = null;
    }
    if (state.gear && state.gear.members) {
        Object.keys(state.gear.members).forEach(id => {
            state.gear.members[id].lengthM = null;
            state.gear.members[id].aM = null;
            state.gear.members[id].bM = null;
            state.gear.members[id].picks = [];
        });
    }
    if (state.gear) state.gear.extraCables = [];
    if (state.gear) {
        state.gear.legs.forEach(l => { l.broken = false; });
        state.gear.uppers.forEach(u => { u.broken = false; });
        if (state.gear.hangers) state.gear.hangers.forEach(h => { h.broken = false; });
    }
}

export function clearSlingLengthOverridesForBeamChange(deps) {
    const { state, syncCableAutoBalanceVisibility } = deps;
    releaseBeamLengthOverrides(state);
    state.slingUserSet = false;
    state.upperSlingLength = null;
    state.lowerSlingLength = null;
    state.hangerSlingLength = 2.0;
    state.slingLength = null;
    state.cableAdjustMode = false;
    state.legDeltaL = [0, 0, 0, 0, 0, 0, 0, 0];
    if (state.gear) {
        const wipe = (rec) => {
            if (!rec) return;
            rec.lengthM = null;
            rec.userSet = false;
            rec.broken = false;
        };
        (state.gear.uppers || []).forEach(wipe);
        (state.gear.legs || []).forEach(wipe);
        (state.gear.hangers || []).forEach(wipe);
    }
    if (typeof syncCableAutoBalanceVisibility === 'function') syncCableAutoBalanceVisibility();
}
