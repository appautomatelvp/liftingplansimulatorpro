// @purpose: Gắn sự kiện cho panel Gear Editor, phím tắt Ctrl/Escape, thu thập gizmo tương tác 3D và điều khiển kéo móc cẩu
import { gearRecord, gearTitle } from './GearCoreAndOverrides.js';
import { selectedRiggingActionText, cutSelectedRiggingCables } from './CutToolHoverAndPick.js';
import { setCutToolActive, syncCutToolButton, repairSelectedRiggingCables } from './CutToolActionsAndRepair.js';
import { isTypingFocusTarget, setCtrlPickMode, clearCtrlHoverHighlight } from './CtrlPickHighlightController.js';

export function bindGearEditor(rt, deps) {
    const { state, closeGearEditor, refreshGearLive, renderGearFields, scheduleRebuildSpreaderVisuals } = deps;
    const closeBtn = document.getElementById('gear-editor-close');
    if (closeBtn) closeBtn.addEventListener('click', () => closeGearEditor());
    const clearBtn = document.getElementById('gear-editor-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => closeGearEditor());
    const cutToolBtn = document.getElementById('btn-cut-tool');
    if (cutToolBtn) {
        cutToolBtn.addEventListener('click', (ev) => {
            setCutToolActive(!state.cutToolActive, ev, rt, deps);
        });
    }
    window.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && state.cutToolActive) {
            setCutToolActive(false, null, rt, deps);
            ev.preventDefault();
        }
        if (ev.key === 'Control' || ev.key === 'Meta' || ev.ctrlKey || ev.metaKey) {
            if (!isTypingFocusTarget(ev.target) && !state.cutToolActive) {
                setCtrlPickMode(true, rt, deps);
            }
        }
        if (ev.key === 'Escape' && document.body.classList.contains('gear-editor-open')) {
            closeGearEditor();
            clearCtrlHoverHighlight(rt, deps);
        }
    });
    window.addEventListener('keyup', (ev) => {
        if (ev.key === 'Control' || ev.key === 'Meta') {
            if (!ev.ctrlKey && !ev.metaKey) setCtrlPickMode(false, rt, deps);
        }
    });
    window.addEventListener('blur', () => setCtrlPickMode(false, rt, deps));

    const cancelActiveToolOnRightClick = (ev) => {
        if (!state.cutToolActive && !rt.ctrlPickActive) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (state.cutToolActive) setCutToolActive(false, ev, rt, deps);
        if (rt.ctrlPickActive) setCtrlPickMode(false, rt, deps);
    };
    window.addEventListener('pointerdown', (ev) => { if (ev.button === 2) cancelActiveToolOnRightClick(ev); }, true);
    window.addEventListener('contextmenu', cancelActiveToolOnRightClick, true);

    document.addEventListener('pointerdown', (ev) => {
        const hasSel = !!(document.body.classList.contains('gear-editor-open')
            || (state.gear.selection && state.gear.selection.length));
        if (!hasSel) return;
        const panel = document.getElementById('gear-editor');
        if (panel && panel.contains(ev.target)) return;
        const canvasEl = deps.renderer?.domElement;
        if (canvasEl && (ev.target === canvasEl || canvasEl.contains(ev.target))) return;
        if (ev.button != null && ev.button !== 0) return;
        if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.detail === 2) return;
        if (state.cutToolActive || ev.shiftKey) return;
        closeGearEditor();
    }, true);

    syncCutToolButton(rt, deps);
    const cutBtn = document.getElementById('gear-editor-cut');
    if (cutBtn) {
        cutBtn.addEventListener('click', () => {
            const target = selectedRiggingActionText(deps) || gearTitle(deps);
            const snapped = cutSelectedRiggingCables(null, deps);
            const status = document.getElementById('sim-status-text');
            if (snapped === 0) {
                if (status) status.textContent = `Không còn cáp nguyên vẹn để cắt trên ${target}.`;
                refreshGearLive();
                renderGearFields();
                return;
            }
            if (status) status.textContent = `Đã chủ động cắt ${target}.`;
            refreshGearLive();
            renderGearFields();
        });
    }
    const repairBtn = document.getElementById('gear-editor-repair');
    if (repairBtn) {
        repairBtn.addEventListener('click', () => {
            const target = selectedRiggingActionText(deps) || gearTitle(deps);
            const repaired = repairSelectedRiggingCables(deps);
            if (repaired === 0) {
                state.gear.selection.forEach(sel => {
                    const rec = gearRecord(sel, deps);
                    if (rec && rec.broken) rec.broken = false;
                });
            }
            const status = document.getElementById('sim-status-text');
            if (status) {
                status.textContent = repaired > 0
                    ? `Đã nối lại ${target}.`
                    : 'Không có cáp đứt để nối lại.';
            }
            refreshGearLive();
            renderGearFields();
        });
    }
    const autoBtn = document.getElementById('gear-editor-auto');
    if (autoBtn) {
        autoBtn.addEventListener('click', () => {
            state.gear.selection.forEach(sel => {
                const rec = gearRecord(sel, deps);
                if (!rec) return;
                if (sel.kind === 'sling') { rec.lengthM = null; rec.swlT = null; rec.massKg = null; }
                if (sel.kind === 'shackle') { rec.swlT = null; rec.massKg = null; }
                if (sel.kind === 'beam') { rec.lengthM = null; rec.widthM = null; rec.massT = null; }
                if (sel.kind === 'member') { rec.lengthM = null; rec.aM = null; rec.bM = null; rec.swlT = null; rec.massT = null; }
            });
            if (typeof scheduleRebuildSpreaderVisuals === 'function') scheduleRebuildSpreaderVisuals();
            renderGearFields();
        });
    }
}

export function getInteractiveGizmos(deps) {
    const { phy, hookAssemblyGroup, cogIndicatorGroup, padEyeMeshes, getCargoGroundAngleGroup } = deps;
    const list = [];
    if (hookAssemblyGroup) hookAssemblyGroup.traverse(o => { if (o.userData?.dragType) list.push(o); });
    if (cogIndicatorGroup) cogIndicatorGroup.traverse(o => { if (o.userData?.dragType) list.push(o); });
    (padEyeMeshes || []).forEach(p => p.traverse(o => { if (o.userData?.dragType) list.push(o); }));
    const cargoGroundAngleGroup = typeof getCargoGroundAngleGroup === 'function' ? getCargoGroundAngleGroup() : null;
    if (cargoGroundAngleGroup && (phy.groundClearance || 0) <= 0.08) {
        cargoGroundAngleGroup.traverse(o => { if (o.userData?.dragType) list.push(o); });
    }
    if (phy._elevationRuler && phy._elevationRuler.dragHandle && phy._elevationRuler.group?.visible) {
        list.push(phy._elevationRuler.dragHandle);
    }
    return list;
}

export function hookDragNowMs() {
    return (typeof performance !== 'undefined' && performance.now)
        ? performance.now()
        : Date.now();
}

export function setHookDragCommand(worldPoint, nowMs, deps) {
    const { THREE, phy, getDragTarget } = deps;
    const dragTarget = typeof getDragTarget === 'function' ? getDragTarget() : null;
    if (!dragTarget || dragTarget.type !== 'hook') return;
    const tMs = nowMs != null ? nowMs : hookDragNowMs();
    const next = new THREE.Vector3(
        THREE.MathUtils.clamp(worldPoint.x, -7, 7),
        THREE.MathUtils.clamp(worldPoint.y, 2.0, 28.0),
        THREE.MathUtils.clamp(worldPoint.z, -6, 6)
    );
    const prev = dragTarget.lastWorld || phy.hookTarget.clone();
    const elapsed = Math.max(0.012, Math.min(0.22, (tMs - (dragTarget.lastMoveMs || tMs)) / 1000));
    const sampleSpeed = THREE.MathUtils.clamp(next.distanceTo(prev) / elapsed, 0, 8.0);
    dragTarget.pointerSpeed = THREE.MathUtils.lerp(
        dragTarget.pointerSpeed == null ? sampleSpeed : dragTarget.pointerSpeed,
        sampleSpeed,
        0.58
    );
    dragTarget.lastWorld = next.clone();
    dragTarget.lastMoveMs = tMs;
    phy.hookTarget.copy(next);

    const inp = document.getElementById('inp-hook-y');
    const val = document.getElementById('val-hook-y');
    if (inp) inp.value = phy.hookTarget.y.toFixed(2);
    if (val) val.textContent = phy.hookTarget.y.toFixed(1) + 'm';
    const status = document.getElementById('sim-status-text');
    if (status) {
        const coupled = (phy.dragHookLoadCoupling || 0) > 0.18;
        status.textContent = coupled
            ? 'Đang kéo móc: cáp đang căng — mô phỏng giảm tốc theo tải và lực căng.'
            : 'Đang kéo móc: cáp còn chùng — phản hồi nhanh theo vận tốc kéo chuột.';
    }
}
