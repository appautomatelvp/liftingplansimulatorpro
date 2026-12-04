// @purpose: Nhận diện họ container ISO, xử lý cấu hình hàng OOG, kích thước kiện hàng và kéo tâm CoG trên bản đồ 2D trong Gear Editor
import { gearRecord } from './GearCoreAndOverrides.js';

export function cargoIsoFamily(type, state) {
    const t = type || state.cargoType;
    if (['container', 'iso20hc', 'iso40', 'iso40hc', 'iso45hc', 'container10', 'iso53hc',
        'container_20ft_glb', 'container_40ft_glb'].includes(t)) return 'dry';
    if (t === 'opentop' || t === 'opentop40') return 'opentop';
    if (t === 'flatrack' || t === 'flatrack20') return 'flatrack';
    if (t === 'platform' || t === 'platform20') return 'platform';
    if (t === 'reefer' || t === 'reefer40' || t === 'reefer20') return 'reefer';
    if (t === 'isotank') return 'isotank';
    if (t === 'halfheight') return 'halfheight';
    if (t === 'drybulk') return 'drybulk';
    return null;
}

export function isOogCapableCargo(type, state) {
    const t = type || state.cargoType;
    return t === 'opentop' || t === 'opentop40'
        || t === 'flatrack' || t === 'flatrack20'
        || t === 'platform' || t === 'platform20';
}

export function isDeckOogCargo(type, state) {
    const t = type || state.cargoType;
    return t === 'flatrack' || t === 'flatrack20'
        || t === 'platform' || t === 'platform20';
}

export function isoSiblingPresets(type, deps) {
    const { state, libraryCatalog } = deps;
    const fam = cargoIsoFamily(type, state);
    const ids = {
        dry: ['container10', 'container', 'iso20hc', 'iso40', 'iso40hc', 'iso45hc'],
        opentop: ['opentop', 'opentop40'],
        flatrack: ['flatrack20', 'flatrack'],
        platform: ['platform20', 'platform'],
        reefer: ['reefer20', 'reefer40', 'reefer'],
        isotank: ['isotank'],
        halfheight: ['halfheight'],
        drybulk: ['drybulk']
    }[fam] || [];
    const cat = (libraryCatalog && libraryCatalog.cargo) ? libraryCatalog.cargo : [];
    return ids.map(id => cat.find(item => item.id === id)).filter(Boolean);
}

export function shortIsoChipLabel(preset) {
    if (!preset) return '';
    const code = preset.isoCode || preset.badge || preset.id;
    const ft = preset.L >= 15 ? '53′'
        : preset.L >= 13 ? '45′'
            : preset.L >= 9 ? '40′'
                : preset.L >= 4 ? '20′'
                    : '10′';
    const hc = preset.H >= 2.85 ? ' HC' : (preset.H <= 0.7 ? '' : '');
    return `${ft}${hc} · ${code}`;
}

export function applyIsoCargoPresetFromEditor(presetId, deps) {
    const {
        state, libraryCatalog, calibratedWeight, setDimAndCoG, syncOogCargoUI,
        stsSpreaderSizeIndependent, resolveStsFitToCargo, applyStsSpreaderSize,
        updateStsBeamDimUI, autoSizeGearForLoad, rebuildCargoAndRig,
        draw2DFootprintMap, refreshGearLive, renderGearFields
    } = deps;
    const cat = (libraryCatalog && libraryCatalog.cargo) ? libraryCatalog.cargo : [];
    const preset = cat.find(item => item.id === presetId);
    if (!preset || !preset.L) return;
    state.cargoType = presetId;
    state.isoCode = preset.isoCode || null;
    state.tareT = preset.tareT != null ? preset.tareT : null;
    state.maxPayloadT = preset.maxPayloadT != null ? preset.maxPayloadT : null;
    state.maxGrossT = preset.maxGrossT != null ? preset.maxGrossT : null;
    if (!state.weightUserSet) {
        state.weight = (typeof calibratedWeight === 'function' ? calibratedWeight(presetId, preset.L, preset.W, preset.H) : null) || preset.weight;
    }
    if (typeof setDimAndCoG === 'function') {
        setDimAndCoG({
            L: preset.L, W: preset.W, H: preset.H,
            weight: state.weight,
            cogX: preset.cogX != null ? preset.cogX : state.cogX,
            cogY: preset.cogY != null ? preset.cogY : state.cogY,
            cogZ: preset.cogZ != null ? preset.cogZ : state.cogZ
        });
    }
    document.querySelectorAll('#cargo-library .card-btn').forEach(card => {
        card.classList.toggle('active', card.dataset.cargo === presetId);
    });
    if (typeof syncOogCargoUI === 'function') syncOogCargoUI(true);
    {
        const indep = (typeof stsSpreaderSizeIndependent === 'function')
            ? stsSpreaderSizeIndependent()
            : (state.stsSizeLinked === false || (state.stsAttachMode || 'direct') === 'cable');
        if (state.beamType === 'container_spreader' && !state.stsTwinLift && !indep
            && typeof resolveStsFitToCargo === 'function'
            && typeof applyStsSpreaderSize === 'function') {
            resolveStsFitToCargo();
            applyStsSpreaderSize(state.stsSizeFt || 40, { skipCargo: true });
        } else if (typeof updateStsBeamDimUI === 'function') {
            updateStsBeamDimUI();
        }
    }
    if (typeof autoSizeGearForLoad === 'function') {
        autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
    }
    if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(true);
    if (typeof draw2DFootprintMap === 'function') draw2DFootprintMap();
    if (typeof refreshGearLive === 'function') refreshGearLive();
    if (typeof renderGearFields === 'function') renderGearFields();
}

export function toggleOogHasCargoFromEditor(deps) {
    const {
        state, calibratedWeight, setDimAndCoG, autoSizeGearForLoad,
        syncOogCargoUI, rebuildCargoAndRig, refreshGearLive, renderGearFields
    } = deps;
    state.oogHasCargo = !state.oogHasCargo;
    if (!state.weightUserSet) {
        const tare = state.tareT != null ? state.tareT
            : ((state.cargoType === 'flatrack' || state.cargoType === 'flatrack20') ? 4.8
                : ((state.cargoType === 'platform' || state.cargoType === 'platform20') ? 5.5 : 2.4));
        const loadedW = (typeof calibratedWeight === 'function')
            ? (calibratedWeight(state.cargoType, state.L, state.W, state.H) || 20)
            : 20;
        const evenW = Math.max(2, Math.round(loadedW / 2) * 2);
        const evenTare = Math.max(2, Math.round((Number(tare) || 2) / 2) * 2);
        state.weight = state.oogHasCargo ? evenW : evenTare;
        if (typeof setDimAndCoG === 'function') {
            setDimAndCoG({
                L: state.L, W: state.W, H: state.H, weight: state.weight,
                cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ
            });
        }
        if (typeof autoSizeGearForLoad === 'function') {
            autoSizeGearForLoad(state.weight, { betaWorstDeg: 40 });
        }
    }
    if (typeof syncOogCargoUI === 'function') syncOogCargoUI(false);
    if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
    if (typeof refreshGearLive === 'function') refreshGearLive();
    if (typeof renderGearFields === 'function') renderGearFields();
}

export function applyOogFieldFromEditor(key, value, deps) {
    const {
        state, resolveDeckOogGeometry, applyCombinedOogCoGDefault,
        syncCoGSlidersFromState, syncOogCargoUI, rebuildCargoAndRig,
        draw2DFootprintMap, refreshGearLive
    } = deps;
    state[key] = value;
    if (isDeckOogCargo(null, state)) {
        if (typeof resolveDeckOogGeometry === 'function') {
            const g = resolveDeckOogGeometry(state.L, state.W, state.H);
            if (typeof applyCombinedOogCoGDefault === 'function') {
                applyCombinedOogCoGDefault(state.L, state.W, state.H, g);
            }
        }
        if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
    }
    if (typeof syncOogCargoUI === 'function') syncOogCargoUI(false);
    if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
    if (typeof draw2DFootprintMap === 'function') draw2DFootprintMap();
    if (typeof refreshGearLive === 'function') refreshGearLive();
}

export function applyCargoDimFromEditor(partial, deps) {
    const { state, setDimAndCoG, rebuildCargoAndRig, draw2DFootprintMap, refreshGearLive } = deps;
    const c = gearRecord({ kind: 'cargo' }, deps) || {};
    if (cargoIsoFamily(null, state) && (partial.L != null || partial.W != null || partial.H != null)) {
        delete partial.L;
        delete partial.W;
        delete partial.H;
    }
    Object.assign(c, partial);
    state.gear.cargo = c;
    if (partial.weight != null) state.weightUserSet = true;
    if (partial.tareT !== undefined) state.tareT = partial.tareT;
    if (typeof setDimAndCoG === 'function') {
        setDimAndCoG({
            L: c.L != null ? c.L : state.L,
            W: c.W != null ? c.W : state.W,
            H: c.H != null ? c.H : state.H,
            weight: c.weight != null ? c.weight : state.weight,
            cogX: c.cogX != null ? c.cogX : state.cogX,
            cogY: c.cogY != null ? c.cogY : state.cogY,
            cogZ: c.cogZ != null ? c.cogZ : state.cogZ
        });
    }
    if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(partial.L != null || partial.W != null || partial.H != null);
    if (typeof draw2DFootprintMap === 'function') draw2DFootprintMap();
    if (typeof refreshGearLive === 'function') refreshGearLive();
}

export function bindGearCogMapCanvas(canvas, deps) {
    if (!canvas || canvas.dataset.boundCog === '1') return;
    canvas.dataset.boundCog = '1';
    const { THREE, state, syncCoGSlidersFromState } = deps;
    let dragging = false;
    const applyFromEvent = (ev) => {
        const rect = canvas.getBoundingClientRect();
        const mx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
        const mz = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
        const len = Math.max(0.5, state.L || 1);
        const wid = Math.max(0.5, state.W || 1);
        const sc = Math.min((canvas.width - 20) / len, (canvas.height - 18) / wid);
        const cogX = THREE.MathUtils.clamp((mx - canvas.width / 2) / sc, -len * 0.45, len * 0.45);
        const cogZ = THREE.MathUtils.clamp((mz - canvas.height / 2) / sc, -wid * 0.45, wid * 0.45);
        applyCargoDimFromEditor({ cogX, cogZ }, deps);
        if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
        const panel = document.getElementById('gear-editor-fields');
        if (panel) {
            panel.querySelectorAll('[data-gear-cog-key]').forEach(el => {
                const key = el.getAttribute('data-gear-cog-key');
                if (key === 'cogX') el.dispatchEvent(new CustomEvent('gear-sync', { detail: state.cogX }));
                if (key === 'cogZ') el.dispatchEvent(new CustomEvent('gear-sync', { detail: state.cogZ }));
            });
        }
    };
    canvas.addEventListener('pointerdown', (ev) => {
        dragging = true;
        try { canvas.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
        applyFromEvent(ev);
    });
    canvas.addEventListener('pointermove', (ev) => { if (dragging) applyFromEvent(ev); });
    const end = () => { dragging = false; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
}
