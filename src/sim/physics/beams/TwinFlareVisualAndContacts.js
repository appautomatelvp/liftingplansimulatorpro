// @purpose: Đồng bộ hình ảnh góc tách Twin-20ft, tọa độ tai cẩu ngoài và chống xuyên đất mép trong

import { attachWorld } from './BeamSeedingAndAttach.js';
import { cableIsBroken } from './HookTautSyncAndStateHelpers.js';
import {
    stsTwinCableMode,
    twinTwentyLayout,
    ensureTwinCableFlareState,
    ensureTwinCogMarkers,
    clearTwinCogMarkers
} from './StsYawAndTwinLayout.js';
import {
    twinHalfPose,
    twinHalfMatrix,
    resetStsTwinCableFlareVisual
} from './TwinHalfKinematicsAndReset.js';

export function applyStsTwinCableFlareVisual(deps) {
    const { phy, activeCargoVisual } = deps;
    const st = ensureTwinCableFlareState(phy);
    if (!stsTwinCableMode() || !activeCargoVisual) {
        if (st.active) {
            st.sepExtra = 0;
            st.peakSep = 0;
            st.peakPitch = 0;
            resetStsTwinCableFlareVisual(deps);
            st.active = false;
            st.pitchA = 0;
            st.pitchB = 0;
        }
        clearTwinCogMarkers(deps);
        return;
    }
    const fallen = phy.twinFallen || {};
    const layout = twinTwentyLayout(deps);
    const boxA = activeCargoVisual.getObjectByName('Twin_20ft_A');
    const boxB = activeCargoVisual.getObjectByName('Twin_20ft_B');
    const pitch = Math.max(st.pitchA || 0, st.pitchB || 0);
    const poseA = twinHalfPose(-1, pitch, st.sepExtra || 0, layout, deps);
    const poseB = twinHalfPose(1, pitch, st.sepExtra || 0, layout, deps);
    if (boxA && !fallen.A) {
        boxA.position.set(poseA.x, poseA.y, poseA.z);
        boxA.rotation.set(0, 0, poseA.rotZ);
    }
    if (boxB && !fallen.B) {
        boxB.position.set(poseB.x, poseB.y, poseB.z);
        boxB.rotation.set(0, 0, poseB.rotZ);
    }
    ensureTwinCogMarkers(deps);
    st.active = true;
}

export function syncTwinCableLugsFromFlare(deps) {
    const { THREE, state, phy, isoCornerHoleHalf } = deps;
    if (!stsTwinCableMode() || !state.lugs || state.lugs.length < 4) return;
    const st = ensureTwinCableFlareState(phy);
    const layout = twinTwentyLayout(deps);
    const pitch = Math.max(st.pitchA || 0, st.pitchB || 0);
    const hole20 = (typeof isoCornerHoleHalf === 'function')
        ? isoCornerHoleHalf(layout.cL, state.W || 2.438)
        : { hx: 2.9265, hz: layout.hz };
    const matA = twinHalfMatrix(-1, pitch, st.sepExtra || 0, layout, deps);
    const matB = twinHalfMatrix(1, pitch, st.sepExtra || 0, layout, deps);
    const map = [
        { side: 1, sx: 1, sz: 1 },
        { side: -1, sx: -1, sz: 1 },
        { side: -1, sx: -1, sz: -1 },
        { side: 1, sx: 1, sz: -1 }
    ];
    const fallen = phy.twinFallen || {};
    for (let i = 0; i < 4; i++) {
        const m = map[i];
        if ((m.side < 0 && fallen.A) || (m.side > 0 && fallen.B)) continue;
        const mat = m.side > 0 ? matB : matA;
        const local = new THREE.Vector3(
            m.sx * hole20.hx,
            layout.lugY,
            m.sz * (hole20.hz != null ? hole20.hz : layout.hz)
        );
        local.applyMatrix4(mat);
        if (!state.lugs[i]) state.lugs[i] = new THREE.Vector3();
        state.lugs[i].copy(local);
        if (state.lugNormals && state.lugNormals[i]) {
            const n = new THREE.Vector3(0, 1, 0);
            const q = new THREE.Quaternion().setFromAxisAngle(
                new THREE.Vector3(0, 0, 1),
                m.side > 0 ? pitch : -pitch
            );
            n.applyQuaternion(q).normalize();
            state.lugNormals[i].copy(n);
        }
    }
}

/** Contact samples for seating / XPBD: real twin-half corners, not fused AABB. */
export function twinCableContactLocals(deps) {
    const { THREE, state, phy } = deps;
    const st = ensureTwinCableFlareState(phy);
    const layout = twinTwentyLayout(deps);
    const pitch = Math.max(st.pitchA || 0, st.pitchB || 0);
    const H = state.H || layout.lugY * 2;
    const W = state.W || 2.438;
    const fallen = phy.twinFallen || {};
    const pts = [];
    [-1, 1].forEach(side => {
        if ((side < 0 && fallen.A) || (side > 0 && fallen.B)) return;
        const mat = twinHalfMatrix(side, pitch, st.sepExtra || 0, layout, deps);
        [-1, 1].forEach(lx => [-1, 1].forEach(ly => [-1, 1].forEach(lz => {
            pts.push(new THREE.Vector3(
                lx * layout.cL * 0.5,
                ly * H * 0.5,
                lz * W * 0.5
            ).applyMatrix4(mat));
        })));
    });
    return pts;
}

/** Junction-end bottom toes in cargo-local (nothing lifts these — they must drag). */
export function twinInnerBottomLocals(pitchAbs, sepExtra, layout, deps) {
    const { THREE, state, phy } = deps;
    const lay = layout || twinTwentyLayout(deps);
    const H = state.H || lay.lugY * 2;
    const W = state.W || 2.438;
    const fallen = phy.twinFallen || {};
    const pts = [];
    [-1, 1].forEach(side => {
        if ((side < 0 && fallen.A) || (side > 0 && fallen.B)) return;
        const mat = twinHalfMatrix(side, pitchAbs, sepExtra || 0, lay, deps);
        const innerX = -side * lay.cL * 0.5;
        [-1, 1].forEach(sz => {
            pts.push(new THREE.Vector3(innerX, -H * 0.5, sz * W * 0.5).applyMatrix4(mat));
        });
    });
    return pts;
}

export function twinInnerBottomWorldMinY(pitchAbs, sepExtra, layout, deps) {
    const { phy } = deps;
    let minY = Infinity;
    twinInnerBottomLocals(pitchAbs, sepExtra, layout, deps).forEach(pLoc => {
        const w = pLoc.clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
        if (w.y < minY) minY = w.y;
    });
    return minY;
}

export function twinPitchToPlantInner(sepExtra, layout, deps) {
    const { phy, supportY } = deps;
    const lay = layout || twinTwentyLayout(deps);
    const sY = (typeof supportY === 'function')
        ? supportY(phy.cargoPos.x, phy.cargoPos.z)
        : 0;
    let lo = 0;
    let hi = 1.05;
    if (twinInnerBottomWorldMinY(0, sepExtra, lay, deps) <= sY + 0.01) return 0;
    for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) * 0.5;
        const y = twinInnerBottomWorldMinY(mid, sepExtra, lay, deps);
        if (y > sY + 0.004) lo = mid;
        else hi = mid;
    }
    return (lo + hi) * 0.5;
}

/** True when at least one lower leg is geometrically taking load (not slack). */
export function stsLegsGeometricallyTaut(eps, deps) {
    const { state, phy } = deps;
    const tol = eps != null ? eps : 0.02;
    return (phy.cables || []).some(c => {
        if (c.role !== 'leg' || cableIsBroken(c, state) || !c.a || !c.b) return false;
        const span = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
        return span >= (c.L0 || 1) - tol;
    });
}

export function clampTwinInnerToesPenetration(pitchAbs, sepExtra, layout, deps) {
    const { phy, supportY } = deps;
    const lay = layout || twinTwentyLayout(deps);
    const sY = (typeof supportY === 'function')
        ? supportY(phy.cargoPos.x, phy.cargoPos.z)
        : 0;
    const minY = twinInnerBottomWorldMinY(pitchAbs, sepExtra, lay, deps);
    if (!isFinite(minY)) return false;
    if (minY < sY - 0.008) {
        if (!stsLegsGeometricallyTaut(0.03, deps) && (phy.groundClearance || 0) < 0.06) {
            return false;
        }
        phy.cargoPos.y += (sY - minY);
        if (phy.cargoVel) {
            if (phy.cargoVel.y > 0.04) phy.cargoVel.y = 0.04;
            phy.cargoVel.x *= 0.92;
            phy.cargoVel.z *= 0.92;
        }
        if (phy.cargoOmega) phy.cargoOmega.multiplyScalar(0.88);
        return true;
    }
    return Math.abs(minY - sY) <= 0.04;
}
