// @purpose: Xử lý sự kiện nhấn chuột xuống trên khung nhìn 3D (cắt cáp, Ctrl-marquee, chọn thiết bị, bắt đầu kéo móc/CoG/LP/Yaw/Thước)
import { clearCutHoverVisual, pickSlingCutHit } from './CutToolHoverAndPick.js';
import { collapsePanelsForCanvasClick, cutCableAtHit } from './CutToolActionsAndRepair.js';
import { applyGearSelection } from './GearSelectionAndRings.js';
import { pickGearHit, pickGearNearPointer } from './GearRaycastPicker.js';
import { getInteractiveGizmos, hookDragNowMs } from './GearEditorBinderAndGizmos.js';

export function onPointerDown(e, rt, deps) {
    const {
        THREE, state, phy, L, GFX, mouse, raycaster, renderer, controls,
        getCamera, setDragTarget, dragPlane, cogIndicatorGroup, padEyeMeshes,
        cargoRootGroup, getActiveCargoVisual, syncPoseLockUI, applyXRayToCargo,
        syncDisplayOptionsUI, selectLPTab, groundSurfaceY,
        closeGearEditor, refreshGearLive, renderGearFields
    } = deps;
    if (e.button != null && e.button !== 0) return;
    const camera = getCamera();
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);

    const onCanvas = e.target === renderer?.domElement;
    if (onCanvas && !e.shiftKey && !state.cutToolActive && e.detail !== 2 && !e.altKey && !e.ctrlKey && !e.metaKey) {
        collapsePanelsForCanvasClick(deps);
    }

    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !state.cutToolActive) {
        return;
    }

    if (state.cutToolActive) {
        const cutHit = pickSlingCutHit(44, deps) || pickGearHit({ withPoint: true }, deps);
        if (cutHit && cutHit.kind === 'sling' && cutHit.point) {
            const ok = cutCableAtHit(cutHit, cutHit.point, deps);
            clearCutHoverVisual(rt, deps);
            const status = document.getElementById('sim-status-text');
            if (status && !ok) {
                status.textContent = L('That sling is already cut.', 'Sợi cáp này đã bị cắt.');
            }
            if (typeof refreshGearLive === 'function') refreshGearLive();
            if (typeof renderGearFields === 'function') renderGearFields();
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        const status = document.getElementById('sim-status-text');
        if (status) {
            status.textContent = L(
                'Scissors: move closer to a rope or chain until it flashes red, then click (right-click to exit).',
                'Kéo cắt: đưa gần cáp/xích đến khi nháy đỏ, rồi bấm (chuột phải để tắt).'
            );
        }
        e.preventDefault();
        e.stopPropagation();
        return;
    }

    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.detail !== 2) {
        rt.pendingCtrlSelect = {
            x0: e.clientX,
            y0: e.clientY,
            x1: e.clientX,
            y1: e.clientY,
            additive: true
        };
        rt.marqueeSelect = null;
        setDragTarget(null);
        controls.enabled = false;
        if (state.cameraFollow) state.cameraFollow.orbiting = true;
        e.preventDefault();
        e.stopPropagation();
        return;
    }

    const forceSelect = e.detail === 2 || e.altKey;
    const gizmoHits = raycaster.intersectObjects(getInteractiveGizmos(deps), false);
    const wantGizmoDrag = !forceSelect && gizmoHits.length > 0;
    rt.plainClickCandidate = (onCanvas && !forceSelect && !wantGizmoDrag && !e.shiftKey && !e.ctrlKey && !e.metaKey)
        ? { x0: e.clientX, y0: e.clientY }
        : null;

    if (forceSelect) {
        let gear = pickGearNearPointer(e.clientX, e.clientY, 48, rt, deps);
        if (!gear && gizmoHits.length) {
            const dt = gizmoHits[0].object.userData.dragType;
            if (dt === 'lp') gear = { kind: 'shackle', role: null, index: gizmoHits[0].object.userData.lpIndex };
            else if (dt === 'hook') gear = { kind: 'hook', role: null, index: 0 };
            else if (dt === 'cog') gear = { kind: 'cargo', role: null, index: 0 };
        }
        if (gear) {
            applyGearSelection(gear, e, deps);
            setDragTarget(null);
            controls.enabled = true;
            document.body.style.cursor = 'default';
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        closeGearEditor();
    }

    if (gizmoHits.length > 0 && wantGizmoDrag) {
        const hitObj = gizmoHits[0].object;
        const { dragType, lpIndex } = hitObj.userData;
        controls.enabled = false;
        document.body.style.cursor = 'grabbing';

        if (dragType === 'hook') {
            setDragTarget({
                type: 'hook',
                pointerSpeed: 0.25,
                lastWorld: phy.hookTarget.clone(),
                lastMoveMs: hookDragNowMs()
            });
            phy.dragHookSpeed = 0;
            phy.dragHookLoadCoupling = 0;
            if (state.poseLock) {
                state.poseLock = false;
                if (typeof syncPoseLockUI === 'function') syncPoseLockUI();
            }
            if (typeof window.setCameraFocusOverride === 'function') {
                window.setCameraFocusOverride('hook', 0, 3500);
            }
            const camDir = new THREE.Vector3();
            camera.getWorldDirection(camDir);
            camDir.y = 0; camDir.normalize();
            dragPlane.setFromNormalAndCoplanarPoint(camDir, phy.hookPos);
            document.getElementById('sim-status-text').textContent = 'Đang kéo móc. Cáp giữ đúng chiều dài đã đặt: chùng thì nằm trên nóc, căng tới đâu thì nhấc điểm đó lên trước.';
        } else if (dragType === 'cog') {
            controls.enabled = false;
            const worldCoG = new THREE.Vector3();
            cogIndicatorGroup.getWorldPosition(worldCoG);
            const camDir = new THREE.Vector3();
            camera.getWorldDirection(camDir);
            const cogAxis = hitObj.userData.cogAxis || 'free';
            const startHit = gizmoHits[0].point ? gizmoHits[0].point.clone() : worldCoG.clone();
            if (GFX && GFX.buildCogDragPlane) {
                dragPlane.copy(GFX.buildCogDragPlane({ THREE, axis: cogAxis, worldCoG, cameraDir: camDir, cargoQuat: phy.cargoQuat, shiftDepth: false }));
            } else {
                dragPlane.setFromNormalAndCoplanarPoint(camDir, startHit);
            }
            const startWorld = new THREE.Vector3();
            if (!raycaster.ray.intersectPlane(dragPlane, startWorld)) startWorld.copy(startHit);
            const prevXRay = Boolean(state.xrayCargo);
            state.xrayCargo = true;
            state._cogDragMode = 'screen';
            const activeVisual = typeof getActiveCargoVisual === 'function' ? getActiveCargoVisual() : null;
            if (typeof applyXRayToCargo === 'function') applyXRayToCargo(activeVisual || cargoRootGroup, true);
            if (typeof syncDisplayOptionsUI === 'function') syncDisplayOptionsUI();
            if (GFX && GFX.updateCogFaceProjections) {
                GFX.updateCogFaceProjections(cogIndicatorGroup, { L: state.L, W: state.W, H: state.H, cogX: state.cogX, cogY: state.cogY, cogZ: state.cogZ, activeDrag: true });
            }
            setDragTarget({ type: 'cog', axis: cogAxis, shiftDepth: false, prevXRay, startWorld, startCog: { x: state.cogX || 0, y: state.cogY || 0, z: state.cogZ || 0 }, pointerId: e.pointerId });
            if (typeof window.setCameraFocusOverride === 'function') window.setCameraFocusOverride('cog', 0, 4000);
            e.preventDefault();
            e.stopPropagation();
            try { renderer?.domElement?.setPointerCapture?.(e.pointerId); } catch (_) { /* ignore */ }
            document.getElementById('sim-status-text').textContent = '🎯 Kéo CoG (Lên/Xuống & Ngang theo màn hình) — Giữ thêm SHIFT để chỉnh ĐỘ SÂU (tiến/lùi)';
        } else if (dragType === 'lp') {
            setDragTarget({ type: 'lp', index: lpIndex });
            if (typeof selectLPTab === 'function') selectLPTab(String(lpIndex));
            if (typeof window.setCameraFocusOverride === 'function') {
                window.setCameraFocusOverride('lp', lpIndex, 4000);
            }
            const worldLP = new THREE.Vector3();
            padEyeMeshes[lpIndex].getWorldPosition(worldLP);
            dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), worldLP);
            document.getElementById('sim-status-text').textContent = `📍 Đang kéo trực tiếp Điểm Neo LP${lpIndex + 1} trên mặt kiện hàng...`;
        } else if (dragType === 'cargoYaw') {
            setDragTarget({ type: 'cargoYaw' });
            if (typeof window.setCameraFocusOverride === 'function') {
                window.setCameraFocusOverride('cargoYaw', 0, 3500);
            }
            const gy = (typeof groundSurfaceY === 'function') ? groundSurfaceY(phy.cargoPos.x, phy.cargoPos.z) : 0;
            dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(phy.cargoPos.x, gy, phy.cargoPos.z));
            document.getElementById('sim-status-text').textContent = (state.lang === 'en')
                ? '🧭 Rotating cargo ground orientation (yaw)...'
                : '🧭 Đang kéo xoay hướng kiện hàng trên nền đất...';
        } else if (dragType === 'ruler') {
            const dt = { type: 'ruler', offsetX: 0, offsetZ: 0 };
            setDragTarget(dt);
            const gy = (typeof groundSurfaceY === 'function') ? groundSurfaceY(0, 0) : 0;
            dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, gy, 0));
            const hitPt = new THREE.Vector3();
            if (raycaster.ray.intersectPlane(dragPlane, hitPt) && phy._elevationRuler?.group) {
                dt.offsetX = phy._elevationRuler.group.position.x - hitPt.x;
                dt.offsetZ = phy._elevationRuler.group.position.z - hitPt.z;
            }
            e.preventDefault();
            document.getElementById('sim-status-text').textContent = (state.lang === 'en')
                ? '📏 Dragging 3D Elevation Ruler position on deck...'
                : '📏 Đang kéo đặt vị trí Cây thước đo độ cao 3D...';
        }
    }
}
