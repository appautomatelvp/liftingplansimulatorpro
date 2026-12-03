// @purpose: Cơ học tách rơi tự do nửa container Twin-20ft khi đứt hết cáp góc ngoài

import { cableIsBroken } from './HookTautSyncAndStateHelpers.js';
import { stsTwinCableMode, twinTwentyLayout } from './StsYawAndTwinLayout.js';
import { twinHalfPose } from './TwinHalfKinematicsAndReset.js';

/** Lug indices on each twin 20ft: A (−X)=1,2 ; B (+X)=0,3 */
export function twinHalfLegIndices(side) {
    return side < 0 ? [1, 2] : [0, 3];
}

export function twinHalfFullyCut(side, deps) {
    const { state, phy } = deps;
    return twinHalfLegIndices(side).every(idx => {
        const c = (phy.cables || []).find(x => x.role === 'leg' && x.index === idx);
        return !c || cableIsBroken(c, state);
    });
}

export function clearTwinFallenHalves(deps) {
    const { phy, activeCargoVisual } = deps;
    const fallen = phy.twinFallen;
    if (!fallen) return;
    ['A', 'B'].forEach(key => {
        const h = fallen[key];
        if (!h || !h.mesh) return;
        if (activeCargoVisual && h.mesh.parent !== activeCargoVisual) {
            try {
                activeCargoVisual.attach(h.mesh);
            } catch (e) { /* ignore */ }
        }
        h.mesh.visible = true;
    });
    phy.twinFallen = { A: null, B: null };
    phy.effectiveCargoWeightT = null;
}

/**
 * When both outer legs of one twin 20ft are cut, that half becomes a free
 * rigid body and falls under gravity (fused twin would otherwise hover).
 */
export function detachTwinHalfIfCut(side, deps) {
    const { THREE, state, phy, activeCargoVisual, scene, isoCornerHoleHalf, ensureCableBreakState } = deps;
    if (!stsTwinCableMode() || !twinHalfFullyCut(side, deps)) return false;
    if (!phy.twinFallen) phy.twinFallen = { A: null, B: null };
    const key = side < 0 ? 'A' : 'B';
    if (phy.twinFallen[key]) return false;
    const name = side < 0 ? 'Twin_20ft_A' : 'Twin_20ft_B';
    const box = activeCargoVisual && activeCargoVisual.getObjectByName(name);
    if (!box) return false;

    const layout = twinTwentyLayout(deps);
    const st = phy.twinCableFlare || {};
    const pitch = Math.max(st.pitchA || 0, st.pitchB || 0);
    const localPose = twinHalfPose(side, pitch, st.sepExtra || 0, layout, deps);
    const pos = new THREE.Vector3(localPose.x, localPose.y, localPose.z)
        .applyQuaternion(phy.cargoQuat || new THREE.Quaternion())
        .add(phy.cargoPos);
    const quat = (phy.cargoQuat || new THREE.Quaternion()).clone().multiply(
        new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(0, 0, 1),
            localPose.rotZ || 0
        )
    );

    if (scene && box.parent) {
        try { scene.attach(box); } catch (e) { /* keep parent */ }
    }
    box.position.copy(pos);
    box.quaternion.copy(quat);
    box.updateMatrixWorld(true);

    const H = state.H || 2.591;
    const W = state.W || 2.438;
    const halfMassKg = Math.max(800, ((state.weight || 40) * 1000) * 0.48);
    const v0 = (phy.cargoVel || new THREE.Vector3()).clone();
    v0.y = Math.min(v0.y, -1.6);
    const w0 = (phy.cargoOmega || new THREE.Vector3()).clone().multiplyScalar(0.35);
    w0.z += (side < 0 ? -0.55 : 0.55);

    const lugLocal = {};
    const hole20 = (typeof isoCornerHoleHalf === 'function')
        ? isoCornerHoleHalf(layout.cL, W)
        : { hx: layout.cL * 0.5 - 0.1, hz: W * 0.5 - 0.1 };
    twinHalfLegIndices(side).forEach(idx => {
        const sx = (idx === 0 || idx === 3) ? 1 : -1;
        const sz = (idx === 0 || idx === 1) ? 1 : -1;
        lugLocal[idx] = new THREE.Vector3(
            sx * (hole20.hx != null ? hole20.hx : layout.cL * 0.48),
            H * 0.5,
            sz * (hole20.hz != null ? hole20.hz : W * 0.48)
        );
        const c = (phy.cables || []).find(x => x.role === 'leg' && x.index === idx);
        if (c && typeof ensureCableBreakState === 'function') ensureCableBreakState(c);
    });

    phy.twinFallen[key] = {
        side,
        mesh: box,
        x: pos.clone(),
        q: quat.clone(),
        v: v0,
        w: w0,
        half: { hx: layout.cL * 0.5, hy: H * 0.5, hz: W * 0.5 },
        lugLocal,
        massKg: halfMassKg,
        grounded: false
    };
    const baseW = phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : (state.weight || 40);
    phy.effectiveCargoWeightT = Math.max(4, baseW * 0.52);
    if (phy.twinCableFlare) {
        if (side < 0) phy.twinCableFlare.pitchA = 0;
        else phy.twinCableFlare.pitchB = 0;
    }
    state.poseLock = false;
    phy.rigLive = true;
    return true;
}

export function checkTwinHalfDetachment(deps) {
    const { syncPoseLockUI } = deps;
    if (!stsTwinCableMode()) return;
    const aCut = detachTwinHalfIfCut(-1, deps);
    const bCut = detachTwinHalfIfCut(1, deps);
    if ((aCut || bCut) && typeof syncPoseLockUI === 'function') syncPoseLockUI();
}

export function stepTwinFallenHalves(frameDt, deps) {
    const { THREE, phy, G_EARTH, supportY } = deps;
    const fallen = phy.twinFallen;
    if (!fallen) return;
    const dt = Math.max(1e-4, frameDt || 0.016);
    ['A', 'B'].forEach(key => {
        const h = fallen[key];
        if (!h || !h.x) return;
        if (h.grounded) {
            if (h.mesh) {
                h.mesh.position.copy(h.x);
                h.mesh.quaternion.copy(h.q);
            }
            return;
        }
        h.v.y -= G_EARTH * dt;
        h.v.x *= Math.exp(-dt * 0.35);
        h.v.z *= Math.exp(-dt * 0.35);
        h.w.multiplyScalar(Math.exp(-dt * 1.5));
        if (h.v.length() > 18) h.v.setLength(18);
        if (h.w.length() > 4) h.w.setLength(4);
        h.x.addScaledVector(h.v, dt);
        const wLen = h.w.length();
        if (wLen > 1e-6) {
            h.q.premultiply(
                new THREE.Quaternion().setFromAxisAngle(h.w.clone().multiplyScalar(1 / wLen), wLen * dt)
            ).normalize();
        }
        let minGap = Infinity;
        [-1, 1].forEach(sx => [-1, 1].forEach(sy => [-1, 1].forEach(sz => {
            const wpt = new THREE.Vector3(
                sx * h.half.hx, sy * h.half.hy, sz * h.half.hz
            ).applyQuaternion(h.q).add(h.x);
            const gap = wpt.y - ((typeof supportY === 'function') ? supportY(wpt.x, wpt.z) : 0);
            if (gap < minGap) minGap = gap;
        })));
        if (minGap < 0.02) {
            if (minGap < 0) h.x.y -= minGap;
            if (h.v.y < 0) h.v.y *= -0.08;
            h.v.x *= 0.42;
            h.v.z *= 0.42;
            h.w.multiplyScalar(0.28);
            if (minGap < 0.04 && h.v.length() < 1.8) {
                const e = new THREE.Euler().setFromQuaternion(h.q, 'YXZ');
                e.x *= 0.72;
                e.z *= 0.72;
                if (Math.abs(e.x) < 0.08) e.x = 0;
                if (Math.abs(e.z) < 0.08) e.z = 0;
                h.q.setFromEuler(e);
                let gap2 = Infinity;
                [-1, 1].forEach(sx => [-1, 1].forEach(sy => [-1, 1].forEach(sz => {
                    const wpt = new THREE.Vector3(
                        sx * h.half.hx, sy * h.half.hy, sz * h.half.hz
                    ).applyQuaternion(h.q).add(h.x);
                    const gap = wpt.y - ((typeof supportY === 'function') ? supportY(wpt.x, wpt.z) : 0);
                    if (gap < gap2) gap2 = gap;
                })));
                if (gap2 < 0) h.x.y -= gap2;
            }
            if (Math.abs(h.v.y) < 0.45 && h.v.length() < 0.7) {
                h.v.set(0, 0, 0);
                h.w.set(0, 0, 0);
                h.grounded = true;
            }
        }
        if (h.mesh) {
            h.mesh.position.copy(h.x);
            h.mesh.quaternion.copy(h.q);
            h.mesh.visible = true;
        }
    });
}
