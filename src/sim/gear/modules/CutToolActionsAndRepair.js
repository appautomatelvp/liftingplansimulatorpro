// @purpose: Bật/tắt chế độ kéo cắt cáp, thu gọn panel khi click 3D, thực thi cắt tại điểm chạm, nối cáp và cập nhật nhãn nút
import { gearRecord } from './GearCoreAndOverrides.js';
import {
    selectedCargoSupportCables,
    selectedRiggingCables,
    selectedRiggingActionText,
    clearCutHoverVisual,
    updateCutToolHover
} from './CutToolHoverAndPick.js';

export function syncCutToolButton(rt, deps) {
    const { state, L } = deps;
    const btn = document.getElementById('btn-cut-tool');
    if (!btn) return;
    const on = !!state.cutToolActive;
    btn.classList.toggle('ring-2', on);
    btn.classList.toggle('ring-rose-400', on);
    btn.classList.toggle('bg-rose-700', on);
    btn.classList.toggle('!bg-rose-700', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    document.body.classList.toggle('cut-tool-active', on);
    if (!on) {
        clearCutHoverVisual(rt, deps);
        document.body.style.cursor = '';
        const ghost = document.getElementById('cut-pliers-cursor');
        if (ghost) ghost.style.display = 'none';
    }
    const status = document.getElementById('sim-status-text');
    if (on && status) {
        status.textContent = L(
            'Scissors ON — move near a rope/chain (it flashes red), then click to cut. Right-click or Esc to cancel.',
            'Kéo cắt BẬT — đưa gần cáp/xích (đoạn đó nháy đỏ), rồi bấm để cắt. Chuột phải hoặc Esc để tắt.'
        );
    }
}

export function setCutToolActive(on, ev, rt, deps) {
    const { state, L, setCtrlPickMode } = deps;
    state.cutToolActive = !!on;
    if (state.cutToolActive && typeof setCtrlPickMode === 'function') setCtrlPickMode(false);
    syncCutToolButton(rt, deps);
    if (on) updateCutToolHover(rt, deps);
    if (!state.cutToolActive) {
        const status = document.getElementById('sim-status-text');
        if (status && /kìm|kéo|Pliers|Scissors|cắt đúng|Kéo cắt/i.test(status.textContent || '')) {
            status.textContent = L('Ready', 'Sẵn sàng');
        }
    }
}

export function collapsePanelsForCanvasClick(deps) {
    const { state, closeGearEditor, updateGearSelectionRings, closeRightDrawer, syncSheetButtons } = deps;
    const drawerWasOpen = !!(document.body.classList.contains('drawer-open')
        || (document.getElementById('right-side-drawer') || {}).classList?.contains?.('drawer-open'));
    const gear = document.getElementById('gear-editor');
    const gearWasOpen = !!(document.body.classList.contains('gear-editor-open')
        || (gear && gear.style.display !== 'none' && gear.style.display !== '')
        || (state.gear.selection && state.gear.selection.length));
    if (typeof closeGearEditor === 'function') closeGearEditor();
    else {
        if (gear) gear.style.display = 'none';
        document.body.classList.remove('gear-editor-open');
        state.gear.selection = [];
        if (typeof updateGearSelectionRings === 'function') updateGearSelectionRings();
    }
    if (typeof closeRightDrawer === 'function') closeRightDrawer();
    const compHud = document.getElementById('compliance-hud-panel');
    if (compHud && !compHud.classList.contains('hidden')) {
        compHud.classList.add('hidden');
        document.getElementById('btn-open-compliance')?.classList.remove('active');
    }
    document.body.classList.remove('show-hud', 'show-cam');
    if (window.UI?.layout?.closeAllMenus) window.UI.layout.closeAllMenus();
    if (typeof syncSheetButtons === 'function') syncSheetButtons();
    if (!drawerWasOpen && gearWasOpen) {
        requestAnimationFrame(() => {
            if (typeof window.startCinematicUiFrame === 'function') {
                window.startCinematicUiFrame({ duration: 0.9 });
            }
        });
    }
}

export function cutFractionAlongCable(cable, hitPoint, deps) {
    const { THREE, sling3DPool, attachWorld } = deps;
    if (!cable || !hitPoint) return 0.5;
    const sling = (Array.isArray(sling3DPool) ? sling3DPool : []).find(s =>
        s && s.group && s.group.visible && s.drawMeta
        && s.drawMeta.role === cable.role && s.drawMeta.index === cable.index
        && !s.drawMeta.brokenHalf
    );
    const pts = sling && sling.pathPoints;
    if (pts && pts.length >= 2) {
        let bestD = Infinity;
        let bestAlong = 0;
        let acc = 0;
        let total = 0;
        for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
        total = Math.max(1e-6, total);
        for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1];
            const b = pts[i];
            const ab = b.clone().sub(a);
            const len = ab.length();
            if (len < 1e-8) continue;
            const t = THREE.MathUtils.clamp(hitPoint.clone().sub(a).dot(ab) / (len * len), 0, 1);
            const proj = a.clone().addScaledVector(ab, t);
            const d = proj.distanceToSquared(hitPoint);
            if (d < bestD) {
                bestD = d;
                bestAlong = (acc + len * t) / total;
            }
            acc += len;
        }
        return THREE.MathUtils.clamp(bestAlong, 0.12, 0.88);
    }
    const pA = attachWorld(cable.a);
    const pB = attachWorld(cable.b);
    const ab = pB.clone().sub(pA);
    const lenSq = ab.lengthSq();
    if (lenSq < 1e-8) return 0.5;
    return THREE.MathUtils.clamp(hitPoint.clone().sub(pA).dot(ab) / lenSq, 0.12, 0.88);
}

export function cutCableAtHit(gearData, hitPoint, deps) {
    const { RIG, state, phy, cableIsBroken, noteCableSnap } = deps;
    if (!gearData || gearData.kind !== 'sling') return false;
    const cable = (phy.cables || []).find(c => c.role === gearData.role && c.index === gearData.index);
    if (!cable || cableIsBroken(cable)) return false;
    const frac = cutFractionAlongCable(cable, hitPoint, deps);
    const label = (RIG && RIG.resolveCableLabel)
        ? `cáp ${RIG.resolveCableLabel(cable, cable.index, state, phy)}`
        : 'sợi cáp';
    noteCableSnap(
        cable,
        `✂ Đã cắt ${label} tại ${(frac * 100).toFixed(0)}% chiều dài — hai nửa văng theo trọng lực.`,
        frac
    );
    return true;
}

export function repairSelectedRiggingCables(deps) {
    const { state, cableIsBroken, gearCableRecord, clearCableBreak } = deps;
    const selection = state.gear.selection || [];
    let fixCount = 0;
    const cables = selectedRiggingCables(deps).filter(c => cableIsBroken(c));
    cables.forEach(cable => {
        const rec = gearCableRecord(cable);
        if (rec) rec.broken = false;
        clearCableBreak(cable);
        fixCount++;
    });
    selection.forEach(s => {
        if (s.kind === 'sling') {
            const rec = gearRecord(s, deps);
            if (rec && rec.broken) {
                rec.broken = false;
                fixCount++;
            }
        }
    });
    return fixCount;
}

export function syncGearEditorActionLabels(deps) {
    const { state, phy, cableIsBroken } = deps;
    const cutBtn = document.getElementById('gear-editor-cut');
    const repairBtn = document.getElementById('gear-editor-repair');
    const cargoText = selectedRiggingActionText(deps);
    const sel = state.gear.selection || [];
    const slingItems = sel.filter(s => s.kind === 'sling');
    const hasCargo = sel.some(s => s.kind === 'cargo');

    const anyIntact = slingItems.some(s => {
        const rec = gearRecord(s, deps);
        return rec && !rec.broken;
    }) || (hasCargo && selectedCargoSupportCables(phy).some(c => !cableIsBroken(c)));

    const anyBroken = slingItems.some(s => {
        const rec = gearRecord(s, deps);
        return rec && rec.broken;
    }) || (hasCargo && selectedCargoSupportCables(phy).some(c => cableIsBroken(c)));

    const scissorsSvg = `<svg class="cut-scissors-icon" width="14" height="14" viewBox="0 0 32 32" aria-hidden="true"><circle cx="9" cy="24" r="4.2" fill="none" stroke="#fecdd3" stroke-width="2.4"/><circle cx="23" cy="24" r="4.2" fill="none" stroke="#fecdd3" stroke-width="2.4"/><path fill="#e2e8f0" d="M11.2 20.6 L6.2 5.8 L14.8 13.8 Z"/><path fill="#f8fafc" d="M20.8 20.6 L25.8 5.8 L17.2 13.8 Z"/><circle cx="16" cy="16.2" r="2" fill="#fda4af"/></svg>`;
    if (cutBtn) {
        if (slingItems.length > 0 || hasCargo) {
            cutBtn.style.display = anyIntact ? 'inline-flex' : 'none';
            const label = hasCargo ? `Cắt ${cargoText}` : (sel.length === 1 ? 'Cắt sợi cáp này' : `Cắt cả ${sel.length} cáp`);
            cutBtn.innerHTML = `${scissorsSvg}<span>${label}</span>`;
            cutBtn.title = cargoText ? `Cắt ${cargoText}; kiện hàng sẽ được giải phóng theo trọng lực.` : 'Cắt các cáp đang chọn.';
        } else {
            cutBtn.style.display = 'inline-flex';
            cutBtn.innerHTML = `${scissorsSvg}<span>Cắt thiết bị</span>`;
        }
    }
    if (repairBtn) {
        if (slingItems.length > 0 || hasCargo) {
            repairBtn.style.display = anyBroken ? 'inline-flex' : 'none';
            const label = hasCargo ? `🔗 Nối lại ${cargoText}` : (sel.length === 1 ? '🔗 Nối lại sợi cáp' : '🔗 Nối lại các cáp đứt');
            repairBtn.innerHTML = `<span>🔗</span><span>${label}</span>`;
            repairBtn.title = cargoText ? `Nối lại ${cargoText}.` : 'Nối lại các cáp đang chọn.';
        } else {
            repairBtn.style.display = 'none';
        }
    }
}
