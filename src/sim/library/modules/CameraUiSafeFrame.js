// @purpose: Tính toán vùng khung hình an toàn không bị UI che (Safe NDC) và pan camera mềm vào đúng tỷ lệ 1/3
export function invalidateUiSafeNdcCache(camRt) {
    camRt.uiNdcDirty = true;
    camRt.uiNdcStamp = -1e9;
}

export function computeUiSafeNdcCenter(camRt) {
    const safeGetStyle = (el) => {
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' && el) {
            try { return window.getComputedStyle(el); } catch (e) { /* fallback to inline style */ }
        }
        return (el && el.style) || { getPropertyValue: () => '', display: '', visibility: '' };
    };
    const w = Math.max(1, (typeof window !== 'undefined' && window.innerWidth) || 1280);
    const h = Math.max(1, (typeof window !== 'undefined' && window.innerHeight) || 720);
    let left = 0;
    let right = w;
    let top = 0;
    let bottom = h;
    const topBar = document.getElementById('top-bar');
    if (topBar) {
        const tb = topBar.getBoundingClientRect();
        if (tb.bottom > 0) top = Math.max(top, tb.bottom);
    }
    const dockBar = document.getElementById('bottom-dock-bar');
    if (dockBar) {
        const db = dockBar.getBoundingClientRect();
        if (db.top > 0 && db.top < h) bottom = Math.min(bottom, db.top);
    }

    if (document.body.classList.contains('gear-editor-open')) {
        const gear = document.getElementById('gear-editor');
        let leftEdge = 360;
        if (gear) {
            const st = safeGetStyle(gear);
            if (st.display !== 'none') {
                const r = gear.getBoundingClientRect();
                if (r.width > 40 && r.right > 40) leftEdge = Math.max(r.right, 120);
                else leftEdge = Math.max(gear.offsetWidth + 10, 120);
            }
        }
        left = Math.max(left, Math.min(right - 160, leftEdge + 10));
    } else {
        const compliance = document.getElementById('compliance-hud-panel');
        if (compliance && !compliance.classList.contains('hidden')) {
            const r = compliance.getBoundingClientRect();
            if (r.width > 40 && r.right > 40 && r.left < w * 0.5) {
                left = Math.max(left, Math.min(right - 160, r.right + 8));
            }
        }
        const hud = document.getElementById('dock-hud');
        if (hud) {
            const st = safeGetStyle(hud);
            if (st.display !== 'none' && st.visibility !== 'hidden') {
                const r = hud.getBoundingClientRect();
                if (r.width > 40 && r.right > 40 && r.right < w * 0.42) {
                    left = Math.max(left, Math.min(right - 160, r.right + 6));
                }
            }
        }
    }

    if (document.body.classList.contains('drawer-open')) {
        let drawerW = 420;
        const resolved = (safeGetStyle(document.body).getPropertyValue?.('--safe-right') || '').trim();
        if (resolved.endsWith('px')) {
            const px = parseFloat(resolved);
            if (px > 80) drawerW = px;
        } else {
            const dwVar = (safeGetStyle(document.documentElement).getPropertyValue?.('--drawer-w') || '').trim();
            if (dwVar.endsWith('px')) {
                const px = parseFloat(dwVar);
                if (px > 80) drawerW = px;
            } else if (dwVar.includes('vw')) {
                drawerW = Math.min(480, Math.max(360, w * 0.26));
            }
        }
        const drawer = document.getElementById('right-side-drawer');
        if (drawer && drawer.classList.contains('drawer-open')) {
            const r = drawer.getBoundingClientRect();
            if (r.width > 80 && r.left < w - 20 && r.left > w * 0.35) {
                drawerW = Math.max(drawerW, w - r.left);
            } else if (drawer.offsetWidth > 80) {
                drawerW = Math.max(drawerW, drawer.offsetWidth);
            }
        }
        right = Math.min(right, Math.max(left + 160, w - drawerW));
    }

    const stageW = Math.max(1, right - left);
    const stageH = Math.max(1, bottom - top);
    const drawerOpen = document.body.classList.contains('drawer-open');
    const gearOpen = document.body.classList.contains('gear-editor-open');
    let hx = 0.42;
    if (drawerOpen && !gearOpen) hx = 1 / 3;
    else if (gearOpen && !drawerOpen) hx = 2 / 3;
    else if (drawerOpen && gearOpen) hx = 0.5;
    const hy = 0.55;
    const cx = left + stageW * hx;
    const cy = top + stageH * hy;
    camRt.uiNdc.x = (cx / w) * 2 - 1;
    camRt.uiNdc.y = -((cy / h) * 2 - 1);
    camRt.uiNdc._left = left;
    camRt.uiNdc._right = right;
    camRt.uiNdc._hx = hx;
    return camRt.uiNdc;
}

export function getUiSafeNdcCenter(force, camRt) {
    const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
    const layoutKey = (document.body.classList.contains('drawer-open') ? 'D' : '-')
        + (document.body.classList.contains('gear-editor-open') ? 'G' : '-');
    if (layoutKey !== camRt.uiNdcLayoutKey) {
        camRt.uiNdcLayoutKey = layoutKey;
        camRt.uiNdcDirty = true;
    }
    if (force || camRt.uiNdcDirty || (now - camRt.uiNdcStamp) > camRt.UI_NDC_TTL_MS) {
        computeUiSafeNdcCenter(camRt);
        camRt.uiNdcStamp = now;
        camRt.uiNdcDirty = false;
    }
    return camRt.uiNdc;
}

export function panVectorToPlaceWorldAtNdc(worldPoint, desiredNdc, out, deps) {
    const { camera, camRt } = deps;
    const dest = out || camRt.pan;
    camRt.ndc.copy(worldPoint).project(camera);
    if (!isFinite(camRt.ndc.x) || !isFinite(camRt.ndc.y)) {
        return dest.set(0, 0, 0);
    }
    const dx = desiredNdc.x - camRt.ndc.x;
    const dy = desiredNdc.y - camRt.ndc.y;
    if (dx * dx + dy * dy < 1e-10) return dest.set(0, 0, 0);
    const dist = Math.max(0.8, camera.position.distanceTo(worldPoint));
    const vFov = (camera.fov || 50) * Math.PI / 180;
    const halfH = Math.tan(vFov * 0.5) * dist;
    const halfW = halfH * (camera.aspect || (window.innerWidth / Math.max(1, window.innerHeight)));
    camRt.right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    camRt.up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    return dest
        .copy(camRt.right).multiplyScalar(-dx * halfW)
        .addScaledVector(camRt.up, -dy * halfH);
}

export function applyUiSafePanNow(focusWorld, deps) {
    const { THREE, camera, controls, state, camRt, getCinematicFocusWorld, ensureUiPanBias, setPrevFollowWorldPos } = deps;
    if (!camera || !controls) return false;
    const focus = focusWorld || getCinematicFocusWorld(camRt.focus);
    if (!focus) return false;
    camera.updateMatrixWorld(true);
    const pan = panVectorToPlaceWorldAtNdc(focus, getUiSafeNdcCenter(true, camRt), camRt.pan, deps);
    if (pan.lengthSq() < 1e-8) return false;
    camera.position.add(pan);
    controls.target.add(pan);
    if (state.cameraFollow) {
        if (!state.cameraFollow.lockedOffset) state.cameraFollow.lockedOffset = new THREE.Vector3();
        state.cameraFollow.lockedOffset.copy(camera.position).sub(controls.target);
        const bias = ensureUiPanBias(state.cameraFollow);
        bias.copy(controls.target).sub(focus);
    }
    setPrevFollowWorldPos(null);
    return true;
}

export function reframeAutoToUiSafeCenter(opts, deps) {
    const { camera, controls, state, camRt, ensureCameraFollowState, startCinematicUiFrame, getCinematicFocusWorld } = deps;
    if (!camera || !controls) return false;
    const cf = ensureCameraFollowState();
    if (cf.orbiting || cf.userManual) return false;
    const behavior = cf.behavior || 'cinema';
    // Hold or pure Follow: never yank or auto-zoom the user's current lens when opening/closing tabs
    if (behavior === 'lock' || behavior === 'cinema' || !cf.enabled) return false;
    invalidateUiSafeNdcCache(camRt);

    if (behavior === 'flycam') {
        // keep flycam orbit; only pan into free stage
    } else if (behavior !== 'angleCycle') {
        cf.behavior = 'cinema';
        cf.enabled = true;
        cf.stableView = true;
    }
    cf.paused = false;

    const duration = (opts && opts.duration != null) ? opts.duration : 0.45;
    if (typeof startCinematicUiFrame === 'function') {
        startCinematicUiFrame({ duration, force: true });
    }
    const delay = (opts && opts.delay != null) ? opts.delay : 320;
    setTimeout(() => {
        if (!camera || !controls) return;
        const cur = state.cameraFollow;
        if (!cur || cur.orbiting || cur.userManual || cur.behavior === 'lock') return;
        applyUiSafePanNow(getCinematicFocusWorld(), deps);
        if (typeof window !== 'undefined' && typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
    }, delay);
    return true;
}
