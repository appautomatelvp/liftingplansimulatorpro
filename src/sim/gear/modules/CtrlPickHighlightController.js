// @purpose: Điều khiển vòng tròn Ctrl-pick, làm sáng (hover glow) thiết bị 3D và kiểm tra trạng thái gõ phím
import { gearItemKey } from './GearCoreAndOverrides.js';
import {
    normalizeGearItem,
    collectMeshesForGearItem,
    worldPosForGearItem
} from './GearMeshAndPosResolver.js';

export function ensureCtrlPickCircle() {
    let el = document.getElementById('ctrl-pick-circle');
    if (!el) {
        el = document.createElement('div');
        el.id = 'ctrl-pick-circle';
        document.body.appendChild(el);
    }
    return el;
}

export function isTypingFocusTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
}

export function clearCtrlHoverHighlight(rt, deps) {
    const { state } = deps;
    if (state.gear) state.gear.ctrlHover = null;
    if (!rt.ctrlHoverMeshes) rt.ctrlHoverMeshes = [];
    while (rt.ctrlHoverMeshes.length) {
        const mesh = rt.ctrlHoverMeshes.pop();
        if (!mesh || !mesh.userData) continue;
        if (mesh.userData._ctrlPickOrigMat) {
            mesh.material = mesh.userData._ctrlPickOrigMat;
            delete mesh.userData._ctrlPickOrigMat;
        }
    }
    const el = document.getElementById('ctrl-pick-circle');
    if (el) el.classList.remove('is-hot');
    if (rt.hoverRing) {
        rt.hoverRing.visible = false;
    }
}

export function setCtrlPickMode(on, rt, deps) {
    const { state, L } = deps;
    const want = !!on && !state.cutToolActive && !isTypingFocusTarget(document.activeElement);
    if (want === rt.ctrlPickActive) {
        if (!want) return;
    }
    rt.ctrlPickActive = want;
    document.body.classList.toggle('ctrl-pick-active', want);
    const el = ensureCtrlPickCircle();
    if (!want) {
        el.style.display = 'none';
        el.classList.remove('is-hot');
        clearCtrlHoverHighlight(rt, deps);
        return;
    }
    el.style.display = 'block';
    el.style.left = rt.ctrlPickPointer.x + 'px';
    el.style.top = rt.ctrlPickPointer.y + 'px';
    const status = document.getElementById('sim-status-text');
    if (status) {
        status.textContent = L(
            'Ctrl pick — move the circle onto any part of an object (center not required), then click to edit.',
            'Ctrl chọn — đưa vòng tròn chạm bất kỳ chỗ nào trên vật thể (không cần đúng tâm), rồi click để sửa.'
        );
    }
}

export function ensureCtrlHoverRing(rt, deps) {
    const { THREE, MATS, scene } = deps;
    if (rt.hoverRing) return rt.hoverRing;
    if (!rt.ringSharedGeo) {
        rt.ringSharedGeo = new THREE.TorusGeometry(0.28, 0.016, 8, 24);
    }
    const baseMat = (MATS && (MATS.lpCtrlHover || MATS.lpSelected)) || null;
    const mat = (baseMat && baseMat.clone) ? baseMat.clone() : baseMat;
    if (mat && mat.emissiveIntensity != null) mat.emissiveIntensity = 1.35;
    const ring = new THREE.Mesh(rt.ringSharedGeo, mat);
    ring.visible = false;
    ring.renderOrder = 998;
    if (scene) scene.add(ring);
    rt.hoverRing = ring;
    return ring;
}

export function applyCtrlHoverHighlight(item, rt, deps) {
    const { state, getCamera } = deps;
    const camera = getCamera();
    const key = item ? gearItemKey(item) : null;
    const prev = state.gear && state.gear.ctrlHover
        ? gearItemKey(state.gear.ctrlHover)
        : null;
    if (key === prev && key) {
        const ring = ensureCtrlHoverRing(rt, deps);
        const pos = worldPosForGearItem(item, deps);
        if (pos) {
            ring.visible = true;
            ring.position.copy(pos);
            ring.lookAt(camera.position);
            const pulse = 1.05 + 0.12 * Math.abs(Math.sin(performance.now() * 0.01));
            ring.scale.setScalar(pulse);
        }
        return;
    }
    clearCtrlHoverHighlight(rt, deps);
    if (!item) return;
    state.gear.ctrlHover = normalizeGearItem(item);
    if (!rt.ctrlHoverMeshes) rt.ctrlHoverMeshes = [];
    const meshes = collectMeshesForGearItem(item, deps);
    meshes.forEach(mesh => {
        if (!mesh.material || mesh.userData._ctrlPickOrigMat) return;
        mesh.userData._ctrlPickOrigMat = mesh.material;
        const src = mesh.material;
        const cloned = Array.isArray(src) ? src.map(m => m.clone()) : src.clone();
        const list = Array.isArray(cloned) ? cloned : [cloned];
        list.forEach(m => {
            if (!m) return;
            if (m.emissive) {
                m.emissive.setHex(0x0ea5e9);
                m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.35) + 0.7;
            }
            if (m.color && typeof m.color.offsetHSL === 'function') {
                m.color.offsetHSL(0, 0.05, 0.12);
            }
        });
        mesh.material = cloned;
        rt.ctrlHoverMeshes.push(mesh);
    });
    const ring = ensureCtrlHoverRing(rt, deps);
    const pos = worldPosForGearItem(item, deps);
    if (pos) {
        ring.visible = true;
        ring.position.copy(pos);
        ring.lookAt(camera.position);
    }
    const el = document.getElementById('ctrl-pick-circle');
    if (el) el.classList.add('is-hot');
}

export function updateCtrlPickHover(e, rt, deps) {
    const { state, renderer, mouse, raycaster, getCamera, getDragTarget, pickGearNearPointer, getInteractiveGizmos } = deps;
    const dragTarget = typeof getDragTarget === 'function' ? getDragTarget() : null;
    if (!rt.ctrlPickActive || state.cutToolActive || dragTarget || rt.marqueeSelect || rt.pendingCtrlSelect) {
        if (!rt.ctrlPickActive) clearCtrlHoverHighlight(rt, deps);
        return;
    }
    const el = ensureCtrlPickCircle();
    rt.ctrlPickPointer.x = e.clientX;
    rt.ctrlPickPointer.y = e.clientY;
    el.style.display = 'block';
    el.style.left = e.clientX + 'px';
    el.style.top = e.clientY + 'px';

    const onCanvas = renderer && e.target === renderer.domElement;
    if (!onCanvas) {
        clearCtrlHoverHighlight(rt, deps);
        return;
    }
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, getCamera());
    let gear = typeof pickGearNearPointer === 'function' ? pickGearNearPointer(e.clientX, e.clientY, 48) : null;
    if (!gear && typeof getInteractiveGizmos === 'function') {
        const gizmoHits = raycaster.intersectObjects(getInteractiveGizmos(), false);
        if (gizmoHits.length) {
            const dt = gizmoHits[0].object.userData.dragType;
            if (dt === 'lp') {
                gear = { kind: 'shackle', role: null, index: gizmoHits[0].object.userData.lpIndex };
            } else if (dt === 'hook') {
                gear = { kind: 'hook', role: null, index: 0 };
            } else if (dt === 'cog') {
                gear = { kind: 'cargo', role: null, index: 0 };
            }
        }
    }
    if (gear) applyCtrlHoverHighlight(gear, rt, deps);
    else clearCtrlHoverHighlight(rt, deps);
}
