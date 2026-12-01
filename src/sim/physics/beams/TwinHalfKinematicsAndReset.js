// @purpose: Tính toán động học góc tách Twin-20ft, ma trận xoay nửa container và đặt lại trạng thái flare

import {
    twinTwentyLayout,
    ensureTwinCableFlareState
} from './StsYawAndTwinLayout.js';

/**
 * How far one half's inner bottom toe walks outward when pitched about the
 * outer cable pick. Both halves → total junction gap increase ≈ 2× this.
 */
export function twinCableInnerBottomOutward(pitchRad, layout) {
    const a = Math.max(0, pitchRad || 0);
    if (!(a > 1e-6)) return 0;
    const innerX0 = (layout.gap || 0.076) * 0.5; // +X box inner face at rest
    const botY0 = -(layout.lugY || 1.3);
    const pivotX = layout.hx;
    const pivotY = layout.lugY;
    const dx = innerX0 - pivotX;
    const dy = botY0 - pivotY;
    const nx = pivotX + dx * Math.cos(a) - dy * Math.sin(a);
    return Math.max(0, nx - innerX0);
}

export function twinCableGeometricSep(pitchRad, layout, deps) {
    return 2 * twinCableInnerBottomOutward(pitchRad, layout || twinTwentyLayout(deps));
}

/** Friction retain [0..1] + creep (m/s): heavier + steeper contact → less slide-back. */
export function twinCableFrictionParams(THREE, peakPitchRad, weightT) {
    const ang = Math.sin(THREE.MathUtils.clamp(peakPitchRad || 0, 0, 1.05));
    const wF = THREE.MathUtils.clamp((weightT || 40) / 40, 0.35, 1.8);
    // After first toe scrape, keep most of the opened gap (realistic set-down).
    const retain = THREE.MathUtils.clamp(0.72 + 0.22 * ang + 0.10 * Math.min(1.25, wF), 0.78, 0.97);
    const creep = (0.07 / Math.max(0.45, wF)) * (1.15 - 0.80 * ang);
    return { retain, creep, ang, wF };
}

/**
 * Pose of one 20ft half in cargo-root frame.
 * side +1 = Twin_20ft_B (+X), −1 = Twin_20ft_A (−X).
 */
export function twinHalfPose(side, pitchAbs, sepExtra, layout, deps) {
    const lay = layout || twinTwentyLayout(deps);
    const a = (side >= 0 ? 1 : -1) * Math.max(0, pitchAbs || 0);
    const halfOut = lay.halfSep + 0.5 * Math.max(0, sepExtra || 0);
    const restX = (side >= 0 ? 1 : -1) * halfOut;
    const pivotX = (side >= 0 ? 1 : -1) * lay.hx;
    const lugY = lay.lugY;
    if (!(Math.abs(a) > 1e-5)) {
        return { x: restX, y: 0, z: 0, rotZ: 0 };
    }
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const dx = restX - pivotX;
    const dy = 0 - lugY;
    return {
        x: pivotX + dx * cos - dy * sin,
        y: lugY + dx * sin + dy * cos,
        z: 0,
        rotZ: a
    };
}

export function twinHalfMatrix(side, pitchAbs, sepExtra, layout, deps) {
    const { THREE } = deps;
    const p = twinHalfPose(side, pitchAbs, sepExtra, layout, deps);
    const m = new THREE.Matrix4();
    m.makeRotationZ(p.rotZ);
    m.setPosition(p.x, p.y, p.z);
    return m;
}

/**
 * Place one 20ft half so it pivots about its outer top casting (cable pick),
 * dropping the inner end toward the twin junction.
 */
export function placeTwinHalfAboutOuterPivot(box, restX, pivotX, pitchRad, lugY) {
    if (!box) return;
    const a = pitchRad || 0;
    if (!(Math.abs(a) > 1e-5)) {
        box.position.set(restX, 0, 0);
        box.rotation.set(0, 0, 0);
        return;
    }
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const dx = restX - pivotX;
    const dy = 0 - lugY;
    box.position.set(
        pivotX + dx * cos - dy * sin,
        lugY + dx * sin + dy * cos,
        0
    );
    box.rotation.set(0, 0, a);
}

export function resetStsTwinCableFlareVisual(deps) {
    const { phy, activeCargoVisual } = deps;
    if (!activeCargoVisual) return;
    const a = activeCargoVisual.getObjectByName('Twin_20ft_A');
    const b = activeCargoVisual.getObjectByName('Twin_20ft_B');
    const layout = twinTwentyLayout(deps);
    const st = phy.twinCableFlare;
    const halfOut = layout.halfSep + 0.5 * Math.max(0, (st && st.sepExtra) || 0);
    if (a) {
        a.position.set(-halfOut, 0, 0);
        a.rotation.set(0, 0, 0);
    }
    if (b) {
        b.position.set(halfOut, 0, 0);
        b.rotation.set(0, 0, 0);
    }
}

export function clearStsTwinCableFlareState(deps) {
    const { phy, clearTwinFallenHalves } = deps;
    const st = ensureTwinCableFlareState(phy);
    st.pitchA = 0;
    st.pitchB = 0;
    st.sepExtra = 0;
    st.peakSep = 0;
    st.peakPitch = 0;
    st.targetSmooth = 0;
    st._lugKey = '';
    st._slideLocked = false;
    st._slideBudget = 0;
    st.warned = false;
    st.gapWarned = false;
    resetStsTwinCableFlareVisual(deps);
    st.active = false;
    clearTwinFallenHalves();
}
