// @purpose: Đẩy điểm cáp khỏi vỏ 3D kiện hàng (cả hệ tọa độ cục bộ & thế giới) và tìm cao độ đỉnh vỏ kiện tại (X, Z)
import { releaseLocalBox, pushOutOfCargoShellLocalSpecials } from './CargoShellLocalPushSpecials.js';
import { isClosedBoxIsoCargo, isDeckOogCargoType } from './SlackSlingSolidDrapeGuard.js';

const PLAIN_BOX_TYPES = [
    'container', 'container_20ft_glb', 'iso20hc', 'iso40', 'container_40ft_glb',
    'iso40hc', 'iso45hc', 'container10', 'iso53hc', 'reefer', 'reefer20',
    'reefer40', 'reefer45hc', 'palletwide40', 'palletwide45', 'sideopen20',
    'sideopen45hc', 'doubleend20', 'curtainside40', 'ventilated20',
    'halfheight', 'drybulk', 'hardtop20', 'hardtop40', 'hardtop40hc', 'crate'
];

export function pushOutOfCargoShellLocal(localPt, pad, biasUp, deps) {
    const { THREE, state, RIG, activeCargoVisual } = deps;
    const q = localPt.clone();
    const { cargoType, L, W, H } = state;
    const p = Math.max(0.008, pad || 0.02);
    const up = !!biasUp;

    if (pushOutOfCargoShellLocalSpecials(q, p, up, deps)) {
        return q;
    }

    if (cargoType === 'car') {
        const bodyHx = L * 0.495 + p;
        const bodyHy = H * 0.48 + p;
        const bodyHz = W * 0.48 + p;
        releaseLocalBox(q, 0, H * 0.02, 0, bodyHx, bodyHy, bodyHz, up);
        releaseLocalBox(q, 0, H * 0.28, 0, L * 0.46 + p, H * 0.22 + p, W * 0.44 + p, up);
        return q;
    }

    if (cargoType === 'boat') {
        releaseLocalBox(q, 0, -H * 0.5 + H * 0.28, 0, L * 0.48 + p, H * 0.28 + p, W * 0.48 + p, up);
        releaseLocalBox(q, -L * 0.06, H * 0.14, 0, L * 0.24 + p, H * 0.24 + p, W * 0.36 + p, up);
        return q;
    }

    if (cargoType === 'transformer') {
        const skidH = H * 0.12;
        releaseLocalBox(q, 0, -H * 0.5 + skidH * 0.5, 0, L * 0.5 + p, skidH * 0.5 + p, W * 0.5 + p, up);
        const tankL = L * 0.64, tankH = H * 0.64, tankW = W * 0.72;
        const tankX = L * 0.08, tankY = -H * 0.5 + skidH + tankH * 0.5;
        releaseLocalBox(q, tankX, tankY, 0, tankL * 0.5 + p, tankH * 0.5 + p, tankW * 0.5 + p, up);
        releaseLocalBox(q, L * 0.14, H * 0.36, W * 0.26, L * 0.25 + p, 0.29 + p, 0.29 + p, up);
        releaseLocalBox(q, -L * 0.34, tankY - tankH * 0.08, 0, L * 0.12 + p, tankH * 0.42 + p, tankW * 0.40 + p, up);
        return q;
    }

    const sf = activeCargoVisual && activeCargoVisual.userData && activeCargoVisual.userData.trueSurfaceField;
    if (sf && (sf.detectedSphere || (!PLAIN_BOX_TYPES.includes(cargoType) && !isClosedBoxIsoCargo(state))) && RIG && RIG.projectPointOntoTrueCargoSurface) {
        return RIG.projectPointOntoTrueCargoSurface(q, pad || 0.015, cargoType, { L, W, H }, sf, up);
    }

    if (up) {
        releaseLocalBox(q, 0, 0, 0, L * 0.5 + p, H * 0.5 + p, W * 0.5 + p, true);
        return q;
    }
    const bevel = Math.min(0.06, Math.min(L, W, H) * 0.04);
    const coreHx = Math.max(0.05, L * 0.5 - bevel);
    const coreHy = Math.max(0.05, H * 0.5 - bevel);
    const coreHz = Math.max(0.05, W * 0.5 - bevel);
    const cx = THREE.MathUtils.clamp(q.x, -coreHx, coreHx);
    const cy = THREE.MathUtils.clamp(q.y, -coreHy, coreHy);
    const cz = THREE.MathUtils.clamp(q.z, -coreHz, coreHz);
    const dx = q.x - cx, dy = q.y - cy, dz = q.z - cz;
    const dist = Math.hypot(dx, dy, dz);
    const rad = bevel + p;
    if (dist < rad) {
        if (dist > 1e-5) {
            const s = (rad + 0.004) / dist;
            q.x = cx + dx * s;
            q.y = cy + dy * s;
            q.z = cz + dz * s;
        } else {
            releaseLocalBox(q, 0, 0, 0, L * 0.5 + p, H * 0.5 + p, W * 0.5 + p, up);
        }
    }
    return q;
}

export function pushOutOfCargoShellWorld(worldPt, pad, biasUp, deps) {
    const { phy } = deps;
    const invQ = phy.cargoQuat.clone().invert();
    const local = worldPt.clone().sub(phy.cargoPos).applyQuaternion(invQ);
    const pushedLocal = pushOutOfCargoShellLocal(local, pad, biasUp, deps);
    if (pushedLocal.distanceToSquared(local) < 1e-10) return worldPt.clone();
    return pushedLocal.applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
}

export function cargoShellTopWorldY(worldX, worldZ, radiusMargin, deps) {
    const { THREE, state, phy, resolveDeckOogGeometry } = deps;
    const r = Math.max(0, radiusMargin || 0);
    const samples = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]];
    let maxY = -1e9;
    const testY = phy.cargoPos.y;
    const isDeckOog = isDeckOogCargoType(state);
    const isOt = ['opentop', 'opentop40', 'opentop40hc', 'halfheight'].includes(state.cargoType)
        || (['hardtop20', 'hardtop40', 'hardtop40hc'].includes(state.cargoType) && state.isoVariant === 'openRoof');
    const hasOog = (isDeckOog || isOt) && state.oogHasCargo !== false;
    const maxHalfX = Math.max(state.L, hasOog ? (state.oogCargoL || state.L) : state.L) * 0.54 + 0.15;
    const maxHalfZ = Math.max(state.W, hasOog ? (state.oogCargoW || state.W) : state.W) * 0.54 + 0.15;
    const deckH = Number.isFinite(state.measuredDeckTopY) ? state.measuredDeckTopY : (isDeckOog ? 0.620 : 0.165);
    const deckTopY = -state.H * 0.5 + Math.min(state.H, deckH);
    const oogTopLocalY = ((isDeckOog && typeof resolveDeckOogGeometry === 'function')
        ? resolveDeckOogGeometry(state.L, state.W, state.H, deckTopY).cargoTopY
        : (deckTopY + (isDeckOog ? 0.13 : 0.10) + (state.oogCargoH || state.H))) + (isDeckOog ? 0.09 : 0);
    const probeHeights = [
        -state.H * 0.5 + 0.12,
        0,
        state.H * 0.5 - 0.12
    ];
    if (hasOog) {
        probeHeights.push(deckTopY + 0.25, oogTopLocalY - 0.18, oogTopLocalY - 0.04);
    }
    for (let i = 0; i < samples.length; i++) {
        const sx = worldX + samples[i][0];
        const sz = worldZ + samples[i][1];
        const probe = new THREE.Vector3(sx, testY, sz);
        const invQ = phy.cargoQuat.clone().invert();
        const loc = probe.sub(phy.cargoPos).applyQuaternion(invQ);
        if (Math.abs(loc.x) > maxHalfX || Math.abs(loc.z) > maxHalfZ) continue;
        let bestLocalY = -state.H * 0.5;
        for (let k = 0; k < probeHeights.length; k++) {
            const py = probeHeights[k];
            const pTest = new THREE.Vector3(loc.x, py, loc.z);
            const outP = pushOutOfCargoShellLocal(pTest, 0.01, false, deps);
            if (outP.y > py + 1e-4 && outP.y > bestLocalY) {
                bestLocalY = outP.y;
            }
        }
        const wPt = new THREE.Vector3(loc.x, bestLocalY, loc.z).applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
        if (wPt.y > maxY) maxY = wPt.y;
    }
    return maxY;
}
