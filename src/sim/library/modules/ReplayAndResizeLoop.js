// @purpose: Xử lý thay đổi kích thước khung nhìn, ghi/phát lại Replay 60s, nội suy cubic và túi biến nháp camera 0-alloc
export function onWindowResize(deps) {
    const { GFX, camera, sceneRenderer, renderer } = deps;
    if (typeof window !== 'undefined' && window._dualProj && typeof window._dualProj.resize === 'function') {
        window._dualProj.resize(window.innerWidth, window.innerHeight);
    } else if (GFX && GFX.syncCameraProjectionSize) {
        GFX.syncCameraProjectionSize(camera, window.innerWidth, window.innerHeight);
    } else {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    }
    if (sceneRenderer) {
        sceneRenderer.setSize(window.innerWidth, window.innerHeight);
    } else {
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

export function pushReplaySample(deps) {
    const { RIG, replay, state, phy, activeCargoVisual } = deps;
    if (!replay.recording || !RIG || !RIG.captureReplayFrame) return;
    const res = RIG.captureReplayFrame({ replay, state, phy, activeCargoVisual });
    if (!res) return;
    const lbl = document.getElementById('lbl-replay');
    if (lbl) lbl.textContent = res.full ? 'Đầy 60s' : `REC ${res.t.toFixed(1)}s/60s`;
    if (res.full) document.getElementById('btn-rec')?.classList.remove('ring-2', 'ring-rose-400', 'animate-pulse');
}

export function stepReplay(dt, deps) {
    const { THREE, RIG, replay, state, phy, activeCargoVisual } = deps;
    if (!RIG || !RIG.stepReplayPlayback) { replay.playing = false; return; }
    const res = RIG.stepReplayPlayback({ THREE, replay, state, phy, activeCargoVisual, dt });
    const lbl = document.getElementById('lbl-replay');
    if (lbl) lbl.textContent = res.done ? 'Hết bản ghi' : ('PLAY ' + res.t.toFixed(1) + 's');
    if (res.done) document.getElementById('btn-replay')?.classList.remove('ring-2', 'ring-sky-400');
}

export function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createCameraRuntimeState(THREE) {
    return {
        prevFollowWorldPos: null,
        camCinema: null,
        uiNdc: { x: 0, y: 0, _left: 0, _right: 0 },
        uiNdcStamp: -1e9,
        uiNdcDirty: true,
        uiNdcLayoutKey: '',
        camFollowFrame: 0,
        UI_NDC_TTL_MS: 220,
        simAccumulator: 0,
        shadowTick: 0,
        v1: new THREE.Vector3(),
        v2: new THREE.Vector3(),
        v3: new THREE.Vector3(),
        v4: new THREE.Vector3(),
        right: new THREE.Vector3(),
        up: new THREE.Vector3(),
        ndc: new THREE.Vector3(),
        focus: new THREE.Vector3(),
        offset: new THREE.Vector3(),
        desPos: new THREE.Vector3(),
        pan: new THREE.Vector3()
    };
}
