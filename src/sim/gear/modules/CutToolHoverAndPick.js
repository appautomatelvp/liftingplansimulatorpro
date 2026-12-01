// @purpose: Xác định cáp được chọn để cắt, đánh dấu điểm cắt 3D khi di chuột và ray-pick sợi cáp gần con trỏ
import { gearRecord, gearTitle } from './GearCoreAndOverrides.js';

export function selectedCargoSupportCables(phy) {
    return (phy.cables || []).filter(c => c.role === 'leg' && c.b && c.b.kind === 'cargo');
}

export function selectedRiggingCables(deps) {
    const { state, phy } = deps;
    const selection = state.gear.selection || [];
    const selected = [];
    const seen = new Set();
    const add = cable => {
        if (!cable || seen.has(cable)) return;
        seen.add(cable);
        selected.push(cable);
    };
    if (selection.some(s => s.kind === 'cargo')) {
        selectedCargoSupportCables(phy).forEach(add);
    }
    selection.forEach(sel => {
        if (sel.kind !== 'sling') return;
        add((phy.cables || []).find(c => c.role === sel.role && c.index === sel.index));
    });
    return selected;
}

export function selectedRiggingActionText(deps) {
    const { state, phy } = deps;
    const cargoSelected = (state.gear.selection || []).some(s => s.kind === 'cargo');
    if (!cargoSelected) return null;
    const count = selectedCargoSupportCables(phy).length;
    return count === 1 ? 'cáp nhánh đỡ kiện hàng' : `toàn bộ ${count} cáp nhánh đỡ kiện hàng`;
}

export function cutSelectedRiggingCables(frac, deps) {
    const { state, cableIsBroken, noteCableSnap } = deps;
    const selection = state.gear.selection || [];
    let cutCount = 0;
    const target = selectedRiggingActionText(deps) || gearTitle(deps);
    const cables = selectedRiggingCables(deps).filter(c => !cableIsBroken(c));
    cables.forEach(cable => {
        noteCableSnap(cable, `Đã chủ động cắt ${target}.`, frac);
        cutCount++;
    });
    selection.forEach(s => {
        if (s.kind === 'sling') {
            const rec = gearRecord(s, deps);
            if (rec && !rec.broken) {
                rec.broken = true;
                cutCount++;
            }
        }
    });
    return cutCount;
}

export function ensureCutHoverMarker(rt, deps) {
    const { THREE, scene } = deps;
    if (rt.cutHoverMarker) return rt.cutHoverMarker;
    rt.cutHoverMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        new THREE.MeshBasicMaterial({
            color: 0xff0033,
            transparent: true,
            opacity: 0.92,
            depthTest: false
        })
    );
    rt.cutHoverMarker.renderOrder = 999;
    rt.cutHoverMarker.visible = false;
    scene.add(rt.cutHoverMarker);
    return rt.cutHoverMarker;
}

export function clearCutHoverVisual(rt, deps) {
    const { phy } = deps;
    if (phy && phy.cables) {
        phy.cables.forEach(c => {
            if (!c) return;
            c._cutHover = false;
        });
    }
    rt.cutHoverKey = null;
    if (rt.cutHoverMarker) rt.cutHoverMarker.visible = false;
}

export function pickSlingCutHit(maxPx, deps) {
    const { THREE, phy, mouse, getCamera, sling3DPool, cableIsBroken } = deps;
    const camera = getCamera();
    const radiusPx = maxPx != null ? maxPx : 36;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const sx = (mouse.x + 1) * 0.5 * w;
    const sy = (-mouse.y + 1) * 0.5 * h;
    let best = null;
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpP = new THREE.Vector3();

    const distPointSeg2D = (px, py, ax, ay, bx, by) => {
        const abx = bx - ax, aby = by - ay;
        const apx = px - ax, apy = py - ay;
        const ab2 = abx * abx + aby * aby;
        let t = ab2 > 1e-8 ? (apx * abx + apy * aby) / ab2 : 0;
        t = Math.max(0, Math.min(1, t));
        const qx = ax + abx * t, qy = ay + aby * t;
        return { d: Math.hypot(px - qx, py - qy), t };
    };

    (Array.isArray(sling3DPool) ? sling3DPool : []).forEach(s => {
        if (!s || !s.group || !s.group.visible || !s.drawMeta) return;
        if (s.drawMeta.brokenHalf) return;
        const pts = s.pathPoints;
        if (!pts || pts.length < 2) return;
        const role = s.drawMeta.role || 'leg';
        const index = s.drawMeta.index || 0;
        const cable = (phy.cables || []).find(c => c.role === role && c.index === index);
        if (cable && cableIsBroken(cable)) return;

        let acc = 0;
        const segLens = [];
        for (let i = 0; i < pts.length - 1; i++) {
            const len = pts[i].distanceTo(pts[i + 1]);
            segLens.push(len);
            acc += len;
        }
        const total = Math.max(1e-6, acc);
        let along = 0;
        for (let i = 0; i < pts.length - 1; i++) {
            tmpA.copy(pts[i]).project(camera);
            tmpB.copy(pts[i + 1]).project(camera);
            if ((tmpA.z < -1 && tmpB.z < -1) || (tmpA.z > 1 && tmpB.z > 1)) {
                along += segLens[i];
                continue;
            }
            const ax = (tmpA.x + 1) * 0.5 * w;
            const ay = (-tmpA.y + 1) * 0.5 * h;
            const bx = (tmpB.x + 1) * 0.5 * w;
            const by = (-tmpB.y + 1) * 0.5 * h;
            const hit = distPointSeg2D(sx, sy, ax, ay, bx, by);
            if (hit.d <= radiusPx && (!best || hit.d < best.dPx)) {
                tmpP.copy(pts[i]).lerp(pts[i + 1], hit.t);
                best = {
                    kind: 'sling',
                    role,
                    index,
                    point: tmpP.clone(),
                    frac: (along + segLens[i] * hit.t) / total,
                    dPx: hit.d,
                    sling: s,
                    cable
                };
            }
            along += segLens[i];
        }
    });
    return best;
}

export function updateCutToolHover(rt, deps) {
    const { state } = deps;
    if (!state.cutToolActive) {
        clearCutHoverVisual(rt, deps);
        return;
    }
    const hit = pickSlingCutHit(40, deps);
    const marker = ensureCutHoverMarker(rt, deps);
    if (!hit) {
        clearCutHoverVisual(rt, deps);
        return;
    }
    const key = `${hit.role}|${hit.index}`;
    if (key !== rt.cutHoverKey) {
        clearCutHoverVisual(rt, deps);
        rt.cutHoverKey = key;
        if (hit.cable) {
            hit.cable._cutHover = true;
            hit.cable._cutHoverFlash = true;
            hit.cable._isFlashing = true;
            hit.cable._flashStartTime = performance.now();
        }
    } else if (hit.cable) {
        hit.cable._cutHover = true;
    }
    marker.visible = true;
    marker.position.copy(hit.point);
    const pulse = 0.9 + 0.35 * Math.abs(Math.sin(performance.now() * 0.022));
    marker.scale.setScalar(pulse);
    if (marker.material) marker.material.opacity = 0.75 + 0.25 * pulse;
}
