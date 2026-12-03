// @purpose: Vẽ khung kéo chọn nhiều thiết bị (Ctrl+drag Marquee) và gom danh sách thiết bị nằm trong hình chữ nhật màn hình
import { gearItemKey } from './GearCoreAndOverrides.js';
import { normalizeGearItem, worldToScreenPx } from './GearMeshAndPosResolver.js';

export const CTRL_MARQUEE_THRESH_PX = 8;

export function ensureMarqueeEl(rt) {
    if (rt.gearMarquee && rt.gearMarquee.isConnected) return rt.gearMarquee;
    rt.gearMarquee = document.getElementById('gear-marquee');
    if (!rt.gearMarquee) {
        rt.gearMarquee = document.createElement('div');
        rt.gearMarquee.id = 'gear-marquee';
        document.body.appendChild(rt.gearMarquee);
    }
    return rt.gearMarquee;
}

export function updateMarqueeEl(rt) {
    const el = ensureMarqueeEl(rt);
    if (!rt.marqueeSelect) {
        el.style.display = 'none';
        return;
    }
    const x0 = Math.min(rt.marqueeSelect.x0, rt.marqueeSelect.x1);
    const y0 = Math.min(rt.marqueeSelect.y0, rt.marqueeSelect.y1);
    const w = Math.abs(rt.marqueeSelect.x1 - rt.marqueeSelect.x0);
    const h = Math.abs(rt.marqueeSelect.y1 - rt.marqueeSelect.y0);
    el.style.display = 'block';
    el.style.left = x0 + 'px';
    el.style.top = y0 + 'px';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
}

export function collectGearItemsInScreenRect(x0, y0, x1, y1, deps) {
    const {
        THREE, phy, getCamera, sling3DPool, hwMeshes,
        hookAssemblyGroup, cargoRootGroup, spreaderRootGroup
    } = deps;
    const camera = getCamera();
    const left = Math.min(x0, x1);
    const right = Math.max(x0, x1);
    const top = Math.min(y0, y1);
    const bottom = Math.max(y0, y1);
    if (right - left < 6 && bottom - top < 6) return [];
    const hits = [];
    const seen = new Set();
    const tryAdd = (item, worldPos) => {
        if (!item || !worldPos) return;
        const scr = worldToScreenPx(worldPos, camera);
        if (scr.behind) return;
        if (scr.x < left || scr.x > right || scr.y < top || scr.y > bottom) return;
        const norm = normalizeGearItem(item);
        const key = gearItemKey(norm);
        if (seen.has(key)) return;
        seen.add(key);
        hits.push(norm);
    };

    (sling3DPool || []).forEach(s => {
        if (!s.group || !s.group.visible || !s.drawMeta) return;
        const meta = s.drawMeta;
        const pos = s.lastMid
            || (s.group.getWorldPosition ? (() => { const p = new THREE.Vector3(); s.group.getWorldPosition(p); return p; })() : null);
        if (!pos) return;
        tryAdd({ kind: 'sling', role: meta.role || 'leg', index: meta.index || 0 }, pos);
    });
    (hwMeshes || []).forEach((h, i) => {
        if (!h) return;
        const p = new THREE.Vector3();
        h.getWorldPosition(p);
        tryAdd({ kind: 'shackle', index: i }, p);
    });
    if (hookAssemblyGroup) {
        const p = phy.hookPos ? phy.hookPos.clone() : new THREE.Vector3();
        if (!phy.hookPos) hookAssemblyGroup.getWorldPosition(p);
        tryAdd({ kind: 'hook', index: 0 }, p);
    }
    if (cargoRootGroup) {
        const p = new THREE.Vector3();
        cargoRootGroup.getWorldPosition(p);
        tryAdd({ kind: 'cargo', index: 0 }, p);
    }
    if (spreaderRootGroup && spreaderRootGroup.visible) {
        const p = new THREE.Vector3();
        spreaderRootGroup.getWorldPosition(p);
        tryAdd({ kind: 'beam', index: 0 }, p);
        spreaderRootGroup.traverse(o => {
            if (!o.userData || !o.userData.memberId) return;
            if (!(o.userData.memberBody || o.userData.gearKind === 'member')) return;
            const mp = new THREE.Vector3();
            o.getWorldPosition(mp);
            tryAdd({ kind: 'member', index: 0, memberId: o.userData.memberId }, mp);
        });
    }
    (phy.beamGroups || []).forEach(g => {
        if (!g) return;
        const p = new THREE.Vector3();
        g.getWorldPosition(p);
        tryAdd({ kind: 'beam', index: 0 }, p);
    });
    return hits;
}

export function finishMarqueeSelect(additive, rt, deps) {
    const { state, L, controls, closeGearEditor, setGearSelection } = deps;
    if (!rt.marqueeSelect) return;
    const items = collectGearItemsInScreenRect(
        rt.marqueeSelect.x0, rt.marqueeSelect.y0, rt.marqueeSelect.x1, rt.marqueeSelect.y1, deps
    );
    rt.marqueeSelect = null;
    updateMarqueeEl(rt);
    if (controls) controls.enabled = true;
    document.body.style.cursor = 'default';
    if (!items.length) {
        if (!additive && typeof closeGearEditor === 'function') {
            closeGearEditor();
        }
        const status = document.getElementById('sim-status-text');
        if (status) {
            status.textContent = L(
                'No parts inside the selection box — selection cleared.',
                'Không có thiết bị trong khung chọn — đã bỏ chọn.'
            );
        }
        return;
    }
    if (additive && state.gear.selection.length) {
        const map = new Map(state.gear.selection.map(s => [gearItemKey(s), s]));
        items.forEach(it => map.set(gearItemKey(it), it));
        if (typeof setGearSelection === 'function') setGearSelection([...map.values()]);
    } else if (typeof setGearSelection === 'function') {
        setGearSelection(items);
    }
    const status = document.getElementById('sim-status-text');
    if (status) {
        status.textContent = L(
            `Selected ${state.gear.selection.length} part(s). Edit on the left panel.`,
            `Đã chọn ${state.gear.selection.length} thiết bị. Chỉnh thông số ở panel trái.`
        );
    }
}
