// @purpose: Giải thoát hộp va chạm, xung triệt tiêu vận tốc đóng, tập điểm tiếp xúc kiện hàng và cân bằng dầm

import { cargoHasIntactLoadLegs } from './HookTautSyncAndStateHelpers.js';
import { stsTwinCableMode } from './StsYawAndTwinLayout.js';
import { twinCableContactLocals } from './TwinFlareVisualAndContacts.js';

export function boxExit(THREE, local, hx, hy, hz) {
    const dx = Math.abs(local.x) - hx;
    const dy = Math.abs(local.y) - hy;
    const dz = Math.abs(local.z) - hz;
    if (dx >= 0 || dy >= 0 || dz >= 0) return null;
    let depth = -dx;
    const n = new THREE.Vector3(Math.sign(local.x) || 1, 0, 0);
    if (-dy < depth) { depth = -dy; n.set(0, Math.sign(local.y) || 1, 0); }
    if (-dz < depth) { depth = -dz; n.set(0, 0, Math.sign(local.z) || 1); }
    return { depth: depth, n: n };
}

export function stopClosing(v, w, origin, point, nrm, invM, invI, quat, deps) {
    const { THREE, cableInvMass, alphaFromTorque } = deps;
    const rad = point.clone().sub(origin);
    const comp = Math.max(1e-8, cableInvMass(rad, nrm, quat, invI, invM));
    const vn = nrm.dot(v.clone().add(new THREE.Vector3().crossVectors(w, rad)));
    if (vn >= 0) return;
    const jn = -vn / comp;
    v.addScaledVector(nrm, jn * invM);
    w.add(alphaFromTorque(new THREE.Vector3().crossVectors(rad, nrm.clone().multiplyScalar(jn)), quat, invI));
}

export function shoveBody(body, point, nrm, depth, v, w, maxStep, deps) {
    const want = Math.min(Math.max(0, depth), maxStep != null ? maxStep : 0.28);
    body.x.addScaledVector(nrm, want);
    if (v && w) stopClosing(v, w, body.x, point, nrm, body.invMass, body.invI, body.q, deps);
}

export function contactLocals(deps) {
    const { THREE, state, phy, GFX, dunnageGroup } = deps;
    if (stsTwinCableMode()
        && cargoHasIntactLoadLegs(deps)
        && phy.twinCableFlare
        && (phy.twinCableFlare.active
            || (phy.twinCableFlare.sepExtra || 0) > 0.001
            || (phy.twinCableFlare.pitchA || 0) > 0.001
            || (phy.twinCableFlare.pitchB || 0) > 0.001)) {
        const twinPts = twinCableContactLocals(deps);
        (phy.supportLocals || []).forEach(p => twinPts.push(p.clone()));
        return twinPts;
    }
    const { L, W, H } = state;
    const key = `${Number(L).toFixed(3)}|${Number(W).toFixed(3)}|${Number(H).toFixed(3)}`;
    let cache = phy._contactLocalsCache;
    if (!cache || cache.key !== key) {
        const base = [];
        [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => {
            base.push(new THREE.Vector3(x * L / 2, y * H / 2, z * W / 2));
        })));
        // Underside rib grid aligned with exact dunnage sleeper stations (±0.39L, ±0.13L, 0)
        [-0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.39].forEach(fx => {
            [-0.46, 0, 0.46].forEach(fz => {
                base.push(new THREE.Vector3(fx * L, -H / 2, fz * W));
            });
        });
        cache = { key, base };
        phy._contactLocalsCache = cache;
    }
    const pts = phy._contactLocalsOut || (phy._contactLocalsOut = []);
    pts.length = 0;
    for (let i = 0; i < cache.base.length; i++) pts.push(cache.base[i]);
    if (GFX && GFX.sampleDunnageContactPointsForCargo && dunnageGroup) {
        const dynPts = GFX.sampleDunnageContactPointsForCargo({
            THREE, cargoPos: phy.cargoPos, cargoQuat: phy.cargoQuat, L, W, H, dunnageGroup
        });
        for (let i = 0; i < dynPts.length; i++) pts.push(dynPts[i]);
    }
    if (Array.isArray(phy.supportLocals)) {
        for (let i = 0; i < phy.supportLocals.length; i++) pts.push(phy.supportLocals[i]);
    }
    return pts;
}

export function balanceBeamBridles() {
    // Beam orientation, swing, and equilibrium are governed strictly by XPBD
    // cable constraints, gravity, inertia, and contacts without artificial kinematic overrides.
}
