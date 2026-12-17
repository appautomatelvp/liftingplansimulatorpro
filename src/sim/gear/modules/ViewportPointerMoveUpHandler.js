// @purpose: Xử lý sự kiện di chuyển & thả chuột trên khung nhìn 3D (kéo CoG 3 trục, thước cao độ, góc yaw, móc cẩu, LP và hoàn tất Ctrl-click/marquee)
import { updateCutToolHover } from './CutToolHoverAndPick.js';
import { isTypingFocusTarget, setCtrlPickMode, updateCtrlPickHover } from './CtrlPickHighlightController.js';
import { applyGearSelection } from './GearSelectionAndRings.js';
import { CTRL_MARQUEE_THRESH_PX, updateMarqueeEl, finishMarqueeSelect } from './GearMarqueeSelector.js';
import { pickGearHit, pickGearNearPointer } from './GearRaycastPicker.js';
import { pickBestGearAtScreenPoint } from './GearFullSpanHitHelper.js';
import { getInteractiveGizmos, setHookDragCommand } from './GearEditorBinderAndGizmos.js';

export function onPointerMove(e, rt, deps) {
    const {
        THREE, state, phy, GFX, mouse, raycaster, getCamera,
        getDragTarget, dragPlane, cargoRootGroup, cogIndicatorGroup,
        getActiveCargoVisual, syncCoGSlidersFromState, rebuildCargoAndRig
    } = deps;
    const camera = getCamera();
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);

    rt.ctrlPickPointer.x = e.clientX;
    rt.ctrlPickPointer.y = e.clientY;
    if (rt.plainClickCandidate) {
        const dx = e.clientX - rt.plainClickCandidate.x0;
        const dy = e.clientY - rt.plainClickCandidate.y0;
        if ((dx * dx + dy * dy) > 36) rt.plainClickCandidate = null;
    }
    if ((e.ctrlKey || e.metaKey) && !state.cutToolActive && !isTypingFocusTarget(document.activeElement)) {
        if (!rt.ctrlPickActive) setCtrlPickMode(true, rt, deps);
        updateCtrlPickHover(e, rt, deps);
    } else if (rt.ctrlPickActive && !(e.ctrlKey || e.metaKey)) {
        setCtrlPickMode(false, rt, deps);
    }

    if (state.cutToolActive) {
        updateCutToolHover(rt, deps);
        return;
    }

    if (rt.pendingCtrlSelect && !rt.marqueeSelect) {
        rt.pendingCtrlSelect.x1 = e.clientX;
        rt.pendingCtrlSelect.y1 = e.clientY;
        const dx = rt.pendingCtrlSelect.x1 - rt.pendingCtrlSelect.x0;
        const dy = rt.pendingCtrlSelect.y1 - rt.pendingCtrlSelect.y0;
        if ((dx * dx + dy * dy) >= CTRL_MARQUEE_THRESH_PX * CTRL_MARQUEE_THRESH_PX) {
            rt.marqueeSelect = {
                x0: rt.pendingCtrlSelect.x0,
                y0: rt.pendingCtrlSelect.y0,
                x1: rt.pendingCtrlSelect.x1,
                y1: rt.pendingCtrlSelect.y1,
                additive: !!rt.pendingCtrlSelect.additive
            };
            rt.pendingCtrlSelect = null;
            document.body.style.cursor = 'crosshair';
            updateMarqueeEl(rt);
        }
        return;
    }

    if (rt.marqueeSelect) {
        rt.marqueeSelect.x1 = e.clientX;
        rt.marqueeSelect.y1 = e.clientY;
        updateMarqueeEl(rt);
        document.body.style.cursor = 'crosshair';
        return;
    }

    const dragTarget = typeof getDragTarget === 'function' ? getDragTarget() : null;
    if (!dragTarget) {
        if (rt.ctrlPickActive) return;
        const hits = raycaster.intersectObjects(getInteractiveGizmos(deps), false);
        document.body.style.cursor = hits.length > 0 ? 'grab' : 'default';
        return;
    }

    if (dragTarget.type === 'cog') {
        if (GFX && GFX.syncCogDragShiftMode && GFX.syncCogDragShiftMode({
            THREE, dragTarget, dragPlane, ray: raycaster.ray, camera, cargoRootGroup,
            cargoQuat: phy.cargoQuat, state, shiftPressed: e.shiftKey
        })) {
            document.getElementById('sim-status-text').textContent = dragTarget.shiftDepth
                ? '🎯 Kéo ĐỘ SÂU CoG (Shift: Tiến/Lùi & Trái/Phải theo hướng camera, khóa độ cao)'
                : '🎯 Kéo CoG (Lên/Xuống & Ngang theo màn hình) — Giữ thêm SHIFT để chỉnh ĐỘ SÂU (tiến/lùi)';
        }
        if (GFX && GFX.applyCogDragDelta) {
            GFX.applyCogDragDelta({
                THREE, ray: raycaster.ray, dragPlane, axis: dragTarget.axis || 'free',
                startWorld: dragTarget.startWorld, startCog: dragTarget.startCog,
                cargoRootGroup, state, shiftDepth: Boolean(dragTarget.shiftDepth)
            });
        }
        if (cogIndicatorGroup) {
            cogIndicatorGroup.position.set(state.cogX, state.cogY, state.cogZ);
            if (GFX && GFX.updateCogFaceProjections) {
                GFX.updateCogFaceProjections(cogIndicatorGroup, { L: state.L, W: state.W, H: state.H, cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ, activeDrag: true });
            }
        }
        if (typeof syncCoGSlidersFromState === 'function') syncCoGSlidersFromState();
        window.dispatchEvent(new CustomEvent('safelift:cog-change', { detail: { cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ } }));
        return;
    }

    const intersectPt = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(dragPlane, intersectPt)) return;

    if (dragTarget.type === 'ruler') {
        const rx = THREE.MathUtils.clamp(intersectPt.x + (dragTarget.offsetX || 0), -25, 25);
        const rz = THREE.MathUtils.clamp(intersectPt.z + (dragTarget.offsetZ || 0), -25, 25);
        if (phy._elevationRuler && phy._elevationRuler.setCustomPosition) {
            phy._elevationRuler.setCustomPosition(rx, rz);
        }
        return;
    }

    if (dragTarget.type === 'cargoYaw') {
        const dx = intersectPt.x - phy.cargoPos.x;
        const dz = intersectPt.z - phy.cargoPos.z;
        let angleDeg = -Math.atan2(dz, dx) * 180 / Math.PI;
        angleDeg = !e.shiftKey ? Math.round(angleDeg / 5) * 5 : Math.round(angleDeg);
        if (typeof window.applyYawChange === 'function') window.applyYawChange(angleDeg);
        return;
    }

    if (dragTarget.type === 'hook') {
        setHookDragCommand(intersectPt, null, deps);
    } else if (dragTarget.type === 'lp') {
        const idx = dragTarget.index;
        const activeVisual = typeof getActiveCargoVisual === 'function' ? getActiveCargoVisual() : null;
        const shellHits = activeVisual ? raycaster.intersectObject(activeVisual, true) : [];
        let welded = false;
        for (let hi = 0; hi < shellHits.length; hi++) {
            const meshHit = shellHits[hi];
            if (!meshHit.face || !meshHit.object) continue;
            const nWorld = meshHit.face.normal.clone().transformDirection(meshHit.object.matrixWorld).normalize();
            if (nWorld.dot(raycaster.ray.direction) > -0.04) continue;
            const localPt = cargoRootGroup.worldToLocal(meshHit.point.clone());
            const nLocal = nWorld.clone().transformDirection(new THREE.Matrix4().copy(cargoRootGroup.matrixWorld).invert()).normalize();
            state.lugs[idx].copy(localPt);
            state.lugNormals[idx].copy(nLocal);
            state.pendingConform = 'skip';
            if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
            welded = true;
            break;
        }
        if (!welded) {
            const localPt = cargoRootGroup.worldToLocal(intersectPt.clone());
            const { L, W } = state;
            state.lugs[idx].x = THREE.MathUtils.clamp(localPt.x, -L / 2 + 0.05, L / 2 - 0.05);
            state.lugs[idx].z = THREE.MathUtils.clamp(localPt.z, -W / 2 + 0.05, W / 2 - 0.05);
            state.pendingConform = 'nearest';
            if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
        }
    }
}

export function finishPendingCtrlClick(e, rt, deps) {
    const { state, L, controls, raycaster, closeGearEditor } = deps;
    const gesture = rt.pendingCtrlSelect;
    rt.pendingCtrlSelect = null;
    controls.enabled = true;
    if (state.cameraFollow) state.cameraFollow.orbiting = false;
    if (!gesture) return;
    const gizmoHits = raycaster.intersectObjects(getInteractiveGizmos(deps), false);
    let gear = pickGearNearPointer(gesture.x1, gesture.y1, 48, rt, deps);
    if (!gear && gizmoHits.length) {
        const dt = gizmoHits[0].object.userData.dragType;
        if (dt === 'lp') gear = { kind: 'shackle', role: null, index: gizmoHits[0].object.userData.lpIndex };
        else if (dt === 'hook') gear = { kind: 'hook', role: null, index: 0 };
        else if (dt === 'cog') gear = { kind: 'cargo', role: null, index: 0 };
    }
    if (gear) {
        applyGearSelection(gear, e || { ctrlKey: true }, deps);
        document.body.style.cursor = 'default';
        return;
    }
    closeGearEditor();
    document.body.style.cursor = 'default';
    const status = document.getElementById('sim-status-text');
    if (status) {
        status.textContent = L(
            'Selection cleared. Hold Ctrl to pick or drag a box; Shift+drag orbits the camera.',
            'Đã bỏ chọn. Giữ Ctrl để chọn hoặc kéo khung; Shift+kéo xoay góc camera.'
        );
    }
}

export function onPointerUp(e, rt, deps) {
    const {
        state, phy, L, GFX, mouse, raycaster, renderer, controls, getCamera,
        getDragTarget, setDragTarget, setGearSelection, closeGearEditor, cargoRootGroup, cogIndicatorGroup,
        getActiveCargoVisual, applyXRayToCargo, syncDisplayOptionsUI, rebuildCargoAndRig
    } = deps;
    if (rt.marqueeSelect) {
        rt.plainClickCandidate = null; finishMarqueeSelect(false, rt, deps);
        if (state.cameraFollow) state.cameraFollow.orbiting = false;
        return;
    }
    if (rt.pendingCtrlSelect) {
        rt.plainClickCandidate = null;
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouse, getCamera());
        rt.pendingCtrlSelect.x1 = e.clientX; rt.pendingCtrlSelect.y1 = e.clientY;
        finishPendingCtrlClick(e, rt, deps);
        return;
    }
    const plainCandidate = rt.plainClickCandidate; rt.plainClickCandidate = null; controls.enabled = true;
    const dragTarget = typeof getDragTarget === 'function' ? getDragTarget() : null;
    if (!dragTarget && plainCandidate && (e.button == null || e.button === 0)) {
        const moved = Math.hypot(e.clientX - plainCandidate.x0, e.clientY - plainCandidate.y0);
        if (moved <= 6 && renderer?.domElement && (e.target === renderer.domElement || renderer.domElement.contains(e.target))) {
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            raycaster.setFromCamera(mouse, getCamera());
            const picked = pickBestGearAtScreenPoint(e.clientX, e.clientY, 22, deps, (opts) => pickGearHit(opts, deps));
            if (picked) { if (typeof setGearSelection === 'function') setGearSelection([picked]); }
            else if (typeof closeGearEditor === 'function') closeGearEditor();
        }
    }
    if (dragTarget) {
        if (dragTarget.type === 'cog') {
            state.xrayCargo = Boolean(dragTarget.prevXRay);
            state._cogDragMode = null;
            const activeVisual = typeof getActiveCargoVisual === 'function' ? getActiveCargoVisual() : null;
            if (typeof applyXRayToCargo === 'function') applyXRayToCargo(activeVisual || cargoRootGroup, state.xrayCargo);
            if (typeof syncDisplayOptionsUI === 'function') syncDisplayOptionsUI();
            if (GFX && GFX.updateCogFaceProjections) {
                GFX.updateCogFaceProjections(cogIndicatorGroup, { L: state.L, W: state.W, H: state.H, cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ, activeDrag: false });
            }
            if (typeof rebuildCargoAndRig === 'function') rebuildCargoAndRig(false);
            try { if (dragTarget.pointerId != null) renderer?.domElement?.releasePointerCapture?.(dragTarget.pointerId); } catch (_) { /* ignore */ }
        } else if (dragTarget.type === 'hook') {
            phy.hookTarget.copy(phy.hookPos);
            phy.dragHookSpeed = 0;
            phy.dragHookLoadCoupling = 0;
        }
        setDragTarget(null);
        document.body.style.cursor = 'default';
        document.getElementById('sim-status-text').textContent = L(
            'Hold Ctrl — circle picks a part, click or drag a box to select. Click empty space to clear. Shift+drag adjusts camera angle.',
            'Giữ Ctrl — vòng tròn quét chi tiết, click hoặc kéo khung để chọn. Click chỗ trống để bỏ chọn. Shift+kéo chỉnh góc camera.'
        );
    }
}
