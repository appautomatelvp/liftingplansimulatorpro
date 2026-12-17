// @purpose: Vẽ khung kéo chọn nhiều thiết bị (Ctrl+drag Marquee) và gom danh sách thiết bị cắt ngang toàn thân trong khung hình chữ nhật
import { gearItemKey } from './GearCoreAndOverrides.js';
import { collectFullSpanGearInScreenRect } from './GearFullSpanHitHelper.js';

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
    return collectFullSpanGearInScreenRect(x0, y0, x1, y1, deps);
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
