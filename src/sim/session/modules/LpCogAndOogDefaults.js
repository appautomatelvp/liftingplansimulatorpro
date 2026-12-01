// @purpose: Đồng bộ thanh kéo LP/CoG, khởi tạo thông số mặc định hàng quá khổ OOG và cập nhật nhãn trạng thái OOG
export function selectLPTab(lpKey, deps) {
    const { state, rebuildCargoAndRig } = deps;
    state.selectedLP = lpKey;
    document.querySelectorAll('#lp-tabs button').forEach(b => {
        const isAct = (b.dataset.lp === lpKey);
        b.className = isAct
            ? 'py-1 rounded text-[10px] font-mono font-bold bg-sky-600 text-white border border-sky-400'
            : 'py-1 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700';
    });
    rebuildCargoAndRig(false);
}

export function syncLPSlidersFromState(deps) {
    const { state, L } = deps;
    const sel = state.selectedLP;
    const refIdx = (sel === 'all') ? 0 : parseInt(sel, 10);
    const lp = state.lugs[refIdx];

    document.getElementById('lbl-lp-x').textContent = (sel === 'all')
        ? L('Longitudinal |X| (all 4):', 'Khoảng cách dọc |X| (cả 4):')
        : L(`LP${refIdx + 1} longitudinal X:`, `Tọa độ dọc LP${refIdx + 1} (X):`);
    document.getElementById('lbl-lp-z').textContent = (sel === 'all')
        ? L('Transverse |Z| (all 4):', 'Khoảng cách ngang |Z| (cả 4):')
        : L(`LP${refIdx + 1} transverse Z:`, `Tọa độ ngang LP${refIdx + 1} (Z):`);

    const xVal = (sel === 'all') ? Math.abs(lp.x) : lp.x;
    const zVal = (sel === 'all') ? Math.abs(lp.z) : lp.z;

    const inpX = document.getElementById('inp-lpX');
    inpX.min = (sel === 'all') ? '0.2' : (-state.L / 2).toFixed(2);
    inpX.max = (state.L / 2).toFixed(2);
    inpX.value = xVal;
    document.getElementById('v-lpX').textContent = xVal.toFixed(2);

    const inpZ = document.getElementById('inp-lpZ');
    inpZ.min = (sel === 'all') ? '0.2' : (-state.W / 2).toFixed(2);
    inpZ.max = (state.W / 2).toFixed(2);
    inpZ.value = zVal;
    document.getElementById('v-lpZ').textContent = zVal.toFixed(2);

    const inpY = document.getElementById('inp-lpY');
    inpY.min = (-state.H / 2 + 0.1).toFixed(2);
    inpY.max = (state.H / 2).toFixed(2);
    inpY.value = lp.y;
    document.getElementById('v-lpY').textContent = lp.y.toFixed(2);

    const dL = state.legDeltaL[refIdx];
    document.getElementById('inp-lpDeltaL').value = dL;
    document.getElementById('v-lpDeltaL').textContent = (dL >= 0 ? '+' : '') + dL.toFixed(2);
}

export function syncCoGSlidersFromState(deps) {
    const { state } = deps;
    document.getElementById('inp-cogX').value = state.cogX;
    document.getElementById('v-cogX').textContent = state.cogX.toFixed(2);
    document.getElementById('inp-cogZ').value = state.cogZ;
    document.getElementById('v-cogZ').textContent = state.cogZ.toFixed(2);
    document.getElementById('inp-cogY').value = state.cogY;
    document.getElementById('v-cogY').textContent = state.cogY.toFixed(2);
}

export function applyOogDefaultDimensions(isOpenTop, isPlatform, deps) {
    const { state, resolveDeckOogGeometry, applyCombinedOogCoGDefault } = deps;
    state.oogHasCargo = true;
    if (isOpenTop) {
        state.oogTarp = true;
        state.oogCargoL = Math.round(state.L * 0.86 * 20) / 20;
        state.oogCargoW = Math.round(Math.min(state.W - 0.42, 0.95) * 20) / 20;
        const fitN = state.L > 9 ? 3 : 2;
        const maxDiaByL = (state.L - 0.44 - 0.08 * (fitN - 1)) / fitN;
        state.oogCargoH = Math.round(Math.min(state.H * 1.18, maxDiaByL) * 20) / 20;
    } else {
        state.oogTarp = false;
        state.oogOh = isPlatform ? Math.max(1.2, state.H * 2.4) : 0.30;
        if (isPlatform) {
            state.oogOwL = 0.00;
            state.oogOwR = 0.00;
            state.oogOlF = 0.00;
            state.oogOlR = 0.00;
        } else {
            state.oogOwL = 0.33;
            state.oogOwR = 0.33;
            state.oogOlF = -0.40;
            state.oogOlR = -0.40;
        }
        if (typeof resolveDeckOogGeometry === 'function') {
            const g = resolveDeckOogGeometry(state.L, state.W, state.H);
            if (typeof applyCombinedOogCoGDefault === 'function') {
                applyCombinedOogCoGDefault(state.L, state.W, state.H, g);
            }
        }
    }
}

export function syncOogCargoBadges(isDeckOog, deps) {
    const { state, L } = deps;
    const badge = document.getElementById('lbl-oog-badge');
    if (!badge) return;
    if (!state.oogHasCargo) {
        badge.textContent = L('EMPTY TARE', 'CONT RỖNG');
        badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 border border-slate-500';
    } else if (isDeckOog) {
        const oh = state.oogOh || 0;
        const ow = (state.oogOwL || 0) + (state.oogOwR || 0);
        const ol = (state.oogOlF || 0) + (state.oogOlR || 0);
        const fmt = (v) => (v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2));
        const flags = [];
        if (Math.abs(oh) > 0.04) flags.push(`OH ${fmt(oh)}m`);
        if (Math.abs(ow) > 0.04) flags.push(`OW ${fmt(ow)}m`);
        if (Math.abs(ol) > 0.04) flags.push(`OL ${fmt(ol)}m`);
        const anyOver = oh > 0.04 || ow > 0.04 || ol > 0.04;
        if (flags.length) {
            badge.textContent = (anyOver ? 'OOG: ' : 'INSET: ') + flags.join(' · ');
            badge.className = anyOver
                ? 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40';
        } else {
            badge.textContent = 'IN-GAUGE';
            badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
        }
    } else {
        const deckOffset = 0.18;
        const overH = (state.oogCargoH + deckOffset) - state.H;
        const overW = state.oogCargoW - state.W;
        const overL = state.oogCargoL - state.L;
        const flags = [];
        if (overH > 0.04) flags.push(`OH +${overH.toFixed(2)}m`);
        if (overW > 0.04) flags.push(`OW +${overW.toFixed(2)}m`);
        if (overL > 0.04) flags.push(`OL +${overL.toFixed(2)}m`);
        if (flags.length) {
            badge.textContent = 'OOG: ' + flags.join(' · ');
            badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40';
        } else {
            badge.textContent = 'IN-GAUGE';
            badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
        }
    }
}
