// @purpose: Ghi giá trị thông số thiết bị vào state/vật lý (commitGearField) và đóng/mở panel Gear Editor kèm căn khung camera
import { gearRecord, gearTitle, gearItemLabel } from './GearCoreAndOverrides.js';
import { freezeUnselectedSiblingSpecs } from './GearFullSpanHitHelper.js';

export function commitTargetsFromInput(input, state) {
    if (input && input.dataset.scope === '1') {
        return [{
            kind: input.dataset.kind,
            role: input.dataset.role || null,
            index: parseInt(input.dataset.index, 10) || 0,
            memberId: input.dataset.memberId || null
        }];
    }
    return state.gear.selection.slice();
}

export function commitGearField(input, refreshForm, deps) {
    const {
        THREE, state, phy, CAE, hwMeshes, preserveOtherCables, syncCableRest,
        syncCableControlsSelection, scheduleRebuildSpreaderVisuals,
        computeRiggingMassBreakdown, setDimAndCoG, rebuildCargoAndRig, renderGearFields
    } = deps;
    const key = input.dataset.key;
    const nullable = input.dataset.nullable === '1';
    const raw = input.value.trim();
    if (raw === '' && !nullable) return;
    const isImp = state.unitSystem === 'imperial';
    const isLenField = key === 'lengthM' || key === 'widthM' || key === 'depthM' || key === 'aM' || key === 'bM';
    let value = raw === '' ? null : parseFloat(raw);
    if (raw !== '' && !isFinite(value)) return;
    if (value != null && isImp && isLenField) {
        value = value / 3.2808399;
    }
    const targets = commitTargetsFromInput(input, state);
    const geometryKey = isLenField;
    const slingLength = key === 'lengthM' && targets.length > 0 && targets.every(s => s.kind === 'sling');
    if (slingLength) freezeUnselectedSiblingSpecs(targets, deps);
    if (geometryKey && !slingLength && typeof preserveOtherCables === 'function') preserveOtherCables();
    const shackleMktFn = CAE?.solveMarketShackleSpec || (typeof window !== 'undefined' && window.CAE?.solveMarketShackleSpec);
    targets.forEach(sel => {
        const rec = gearRecord(sel, deps);
        if (!rec) return;
        rec[key] = value;
        if (sel.kind === 'shackle' && key === 'swlT' && value != null && shackleMktFn) {
            const ms = shackleMktFn(value);
            rec.pinMm = ms.pinMm; rec.jawMm = ms.jawMm; rec.sf = 6; rec.mblT = +(Number(value) * 6).toFixed(1);
        }
        if (key === 'lengthM' && (sel.role === 'extra' || sel.kind === 'sling')) {
            rec.userSet = value != null;
            rec._nhomAutoLen = false;
            rec._manualLengthOverride = value != null;
        }
        if (key === 'lengthM' && sel.role && state.heldCableL0 && state.heldCableL0[sel.role]) {
            state.heldCableL0[sel.role][sel.index] = null;
        }
    });
    if (slingLength) {
        if (typeof syncCableRest === 'function') syncCableRest(false);
        if (typeof syncCableControlsSelection === 'function') syncCableControlsSelection();
    } else if (geometryKey || key === 'massT' || key === 'massKg' || key === 'diaMm' || key === 'sf') {
        if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
    }
    if (key === 'diaMm' || key === 'parts' || key === 'slingType' || key === 'grade' || key === 'massKg' || key === 'swlT' || key === 'sf') {
        if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
    }
    if (key === 'jawMm' || key === 'pinMm' || key === 'swlT') {
        targets.forEach(sel => {
            if (sel.kind !== 'shackle' || !hwMeshes || !hwMeshes[sel.index]) return;
            const s = state.gear.shackles[sel.index];
            const jawS = (s.jawMm || 44) / 44;
            const rateS = Math.pow(Math.max(0.4, (s.swlT || 12) / 12), 0.33);
            hwMeshes[sel.index].scale.setScalar(THREE.MathUtils.clamp(jawS * rateS, 0.45, 2.6));
        });
    }
    if (targets.some(s => s.kind === 'cargo')) {
        const c = state.gear.cargo || {};
        state.weightUserSet = key === 'weight';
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
        if (key === 'tareT' && c.tareT != null) state.tareT = c.tareT;
        if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
    }
    if (refreshForm !== false && typeof renderGearFields === 'function') renderGearFields();
    const status = document.getElementById('sim-status-text');
    if (status && refreshForm !== false) status.textContent = `Đã ghi thông số cho ${gearTitle(deps)}.`;
    if (status && slingLength && refreshForm === false) {
        const sel = targets[0];
        const cable = sel && (phy.cables || []).find(c => c.role === sel.role && c.index === sel.index);
        status.textContent = cable
            ? `${gearItemLabel(sel, deps)} dài ${cable.L0.toFixed(2)} m.`
            : `Đã ghi chiều dài cho ${gearItemLabel(sel, deps)}.`;
    }
}

export function openGearEditor(deps) {
    const { state, L, syncSheetButtons, renderGearFields, refreshGearLive } = deps;
    const panel = document.getElementById('gear-editor');
    if (!panel) return;
    state.leftCollapsed = true;
    state.rightCollapsed = true;
    if (typeof syncSheetButtons === 'function') syncSheetButtons();
    panel.style.display = 'block';
    document.body.classList.add('gear-editor-open');
    document.getElementById('gear-editor-title').textContent = gearTitle(deps);
    document.getElementById('gear-editor-sub').textContent = L(
        'Ctrl+drag box to multi-select. Shift+drag adjusts camera. Click empty space to clear.',
        'Ctrl+kéo khung chọn nhiều. Shift+kéo chỉnh góc camera. Click chỗ trống để bỏ chọn.'
    );
    if (typeof renderGearFields === 'function') renderGearFields();
    if (typeof refreshGearLive === 'function') refreshGearLive();
    requestAnimationFrame(() => {
        if (typeof window.invalidateUiSafeNdcCache === 'function') {
            window.invalidateUiSafeNdcCache();
        }
        if (typeof window.markCameraViewSettled === 'function') {
            window.markCameraViewSettled();
        }
        if (state.cameraFollow) state.cameraFollow.suppressUiReframe = false;
        if (typeof window.reframeAutoToUiSafeCenter === 'function') {
            window.reframeAutoToUiSafeCenter({ duration: 0.55, delay: 60 });
        } else if (typeof window.startCinematicUiFrame === 'function') {
            window.startCinematicUiFrame({ duration: 0.55, force: true });
        }
    });
}

export function closeGearEditor(deps) {
    const { state, syncCableControlsSelection, updateGearSelectionRings, clearCtrlHoverHighlight } = deps;
    const panel = document.getElementById('gear-editor');
    const wasOpen = !!(document.body.classList.contains('gear-editor-open')
        || (panel && panel.style.display !== 'none' && panel.style.display !== '')
        || (state.gear.selection && state.gear.selection.length));
    state.gear.selection = [];
    if (panel) panel.style.display = 'none';
    document.body.classList.remove('gear-editor-open');
    if (typeof syncCableControlsSelection === 'function') syncCableControlsSelection();
    if (typeof updateGearSelectionRings === 'function') updateGearSelectionRings();
    if (typeof clearCtrlHoverHighlight === 'function') clearCtrlHoverHighlight();
    if (typeof window.invalidateUiSafeNdcCache === 'function') {
        window.invalidateUiSafeNdcCache();
    }
    if (wasOpen && state.cameraFollow) state.cameraFollow.suppressUiReframe = false;
    if (wasOpen && typeof window.reframeAutoToUiSafeCenter === 'function') {
        window.reframeAutoToUiSafeCenter({ duration: 0.5, delay: 60 });
    } else if (wasOpen && typeof window.startCinematicUiFrame === 'function') {
        window.startCinematicUiFrame({ duration: 0.5, force: true });
    }
}
