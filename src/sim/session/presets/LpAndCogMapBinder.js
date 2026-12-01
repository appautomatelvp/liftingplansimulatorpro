// @purpose: Gắn sự kiện tab tai cẩu LP1-LP4, bản đồ kéo thả trọng tâm 2D CoG và nút đưa CoG về tâm
export function bindLpAndCogMap(deps) {
    const {
        THREE, state, selectLPTab, rebuildCargoAndRig,
        syncCoGSlidersFromState, applyCombinedOogCoGDefault
    } = deps;

    // 6. Individual LP1-LP4 Selector Tabs & Sliders
    document.querySelectorAll('#lp-tabs button').forEach(btn => {
        btn.addEventListener('click', () => selectLPTab(btn.dataset.lp));
    });

    document.getElementById('btn-sym-lugs').addEventListener('click', () => {
        state.legDeltaL = [0, 0, 0, 0];
        selectLPTab('all');
        rebuildCargoAndRig(true);
    });

    const elevBtns = document.querySelectorAll('#lug-elevation-group button');
    elevBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elevBtns.forEach(b => b.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-slate-700 text-slate-300');
            btn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white';
            state.lugElevPreset = btn.dataset.elev;
            state.pendingConform = 'preset';
            rebuildCargoAndRig(false);
        });
    });

    document.getElementById('inp-lpX').addEventListener('input', e => {
        const val = parseFloat(e.target.value);
        document.getElementById('v-lpX').textContent = val.toFixed(2);
        if (state.selectedLP === 'all') {
            const d = Math.abs(val);
            state.lugs[0].x = d; state.lugs[1].x = -d; state.lugs[2].x = -d; state.lugs[3].x = d;
        } else {
            state.lugs[parseInt(state.selectedLP, 10)].x = val;
        }
        rebuildCargoAndRig(false);
    });

    document.getElementById('inp-lpZ').addEventListener('input', e => {
        const val = parseFloat(e.target.value);
        document.getElementById('v-lpZ').textContent = val.toFixed(2);
        if (state.selectedLP === 'all') {
            const d = Math.abs(val);
            state.lugs[0].z = d; state.lugs[1].z = d; state.lugs[2].z = -d; state.lugs[3].z = -d;
        } else {
            state.lugs[parseInt(state.selectedLP, 10)].z = val;
        }
        rebuildCargoAndRig(false);
    });

    document.getElementById('inp-lpY').addEventListener('input', e => {
        const val = parseFloat(e.target.value);
        document.getElementById('v-lpY').textContent = val.toFixed(2);
        if (state.selectedLP === 'all') {
            state.lugs.forEach(p => { p.y = val; });
        } else {
            state.lugs[parseInt(state.selectedLP, 10)].y = val;
        }
        rebuildCargoAndRig(false);
    });

    document.getElementById('inp-lpDeltaL').addEventListener('input', e => {
        const val = parseFloat(e.target.value);
        document.getElementById('v-lpDeltaL').textContent = (val >= 0 ? '+' : '') + val.toFixed(2);
        if (state.selectedLP === 'all') {
            state.legDeltaL = [val, val, val, val];
        } else {
            state.legDeltaL[parseInt(state.selectedLP, 10)] = val;
        }
    });

    // 7. Interactive 2D Map Click/Drag to place CoG
    const mapCanvas = document.getElementById('cog-map-canvas');
    let isDraggingMap = false;
    const updateCoGFromMap = ev => {
        const rect = mapCanvas.getBoundingClientRect();
        const mx = ev.clientX - rect.left;
        const mz = ev.clientY - rect.top;
        const sc = Math.min((mapCanvas.width - 20) / state.L, (mapCanvas.height - 18) / state.W);
        state.cogX = THREE.MathUtils.clamp((mx - mapCanvas.width / 2) / sc, -state.L * 0.45, state.L * 0.45);
        state.cogZ = THREE.MathUtils.clamp((mz - mapCanvas.height / 2) / sc, -state.W * 0.45, state.W * 0.45);
        syncCoGSlidersFromState();
        rebuildCargoAndRig(false);
    };
    mapCanvas.addEventListener('pointerdown', ev => { isDraggingMap = true; updateCoGFromMap(ev); });
    window.addEventListener('pointermove', ev => { if (isDraggingMap) updateCoGFromMap(ev); });
    window.addEventListener('pointerup', () => { isDraggingMap = false; });

    document.getElementById('btn-reset-cog').addEventListener('click', () => {
        const isDeckOog = state.cargoType === 'flatrack' || state.cargoType === 'flatrack20'
            || state.cargoType === 'platform' || state.cargoType === 'platform20';
        if (isDeckOog && state.oogHasCargo !== false && typeof applyCombinedOogCoGDefault === 'function') {
            applyCombinedOogCoGDefault(state.L, state.W, state.H);
        } else {
            state.cogX = 0; state.cogY = 0; state.cogZ = 0;
        }
        state.legDeltaL = [0, 0, 0, 0];
        syncCoGSlidersFromState();
        rebuildCargoAndRig(false);
    });
}
