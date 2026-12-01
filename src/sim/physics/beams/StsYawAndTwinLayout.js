// @purpose: Khóa góc xoay Yaw ngáng STS, bố cục Twin-20ft và cụm hiển thị CoG đôi

/** STS headblock/trolley heading — no free hook-block swivel. */
export function stsLockedYawRad(deps) {
    const { THREE, phy, nominalSpreaderYawDeg } = deps;
    if (phy._stsYawLockRad == null || !isFinite(phy._stsYawLockRad)) {
        phy._stsYawLockRad = THREE.MathUtils.degToRad(nominalSpreaderYawDeg());
    }
    return phy._stsYawLockRad;
}

/** Soft-blend a body's quaternion yaw toward trolley heading (no hard snap → no giật). */
export function softLockYawQuat(THREE, q, wantYaw, maxLean, blend) {
    if (!q) return;
    const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
    let dy = wantYaw - e.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    const k = THREE.MathUtils.clamp(blend != null ? blend : 0.22, 0.05, 1);
    e.y += dy * k;
    e.x = THREE.MathUtils.clamp(e.x, -maxLean, maxLean);
    e.z = THREE.MathUtils.clamp(e.z, -maxLean, maxLean);
    q.setFromEuler(e);
}

/**
 * STS can sway (pitch/roll) but must not spin about vertical like a hook.
 * Soft-locks yaw of spreader + cargo to the trolley heading.
 */
export function constrainStsSpreaderYaw(dt, deps) {
    const { THREE, state, phy } = deps;
    if (state.beamType !== 'container_spreader') return;
    const want = stsLockedYawRad(deps);
    const damp = Math.exp(-(dt || 0.016) * 8.0);
    // Headblock stays level — asymmetric twin/cut load lists the cargo, not the yellow beam.
    const blend = Math.min(1, 18.0 * (dt || 0.016));
    if (phy.cargoOmega) {
        phy.cargoOmega.y *= damp;
        if (Math.abs(phy.cargoOmega.y) < 0.015) phy.cargoOmega.y = 0;
    }
    softLockYawQuat(THREE, phy.cargoQuat, want, 0.12, 0.18);
    (phy.beams || []).forEach(b => {
        if (!b || !b.q) return;
        if (b.w) {
            b.w.x *= Math.exp(-(dt || 0.016) * 22);
            b.w.y *= damp;
            b.w.z *= Math.exp(-(dt || 0.016) * 22);
            if (Math.abs(b.w.y) < 0.015) b.w.y = 0;
            if (Math.abs(b.w.x) < 0.02) b.w.x = 0;
            if (Math.abs(b.w.z) < 0.02) b.w.z = 0;
        }
        softLockYawQuat(THREE, b.q, want, 0.06, 0.16);
        const e = new THREE.Euler().setFromQuaternion(b.q, 'YXZ');
        e.x *= (1 - blend);
        e.z *= (1 - blend);
        if (Math.abs(e.x) < 0.012) e.x = 0;
        if (Math.abs(e.z) < 0.012) e.z = 0;
        e.y = want;
        b.q.setFromEuler(e);
    });
}

/**
 * Twin-lift + outer-only cable was retired: real STS twin uses 8 twistlocks
 * (incl. mid-junction). Kept as permanent false so flare/step paths stay inert.
 */
export function stsTwinCableMode() {
    return false;
}

export function twinTwentyLayout(deps) {
    const { state, isoCornerHoleHalf } = deps;
    const cL = 6.058;
    const gap = 0.076;
    const halfSep = (cL + gap) * 0.5;
    const holes = (typeof isoCornerHoleHalf === 'function')
        ? isoCornerHoleHalf(state.L || 12.192, state.W || 2.438)
        : { hx: 5.9925, hz: 1.1295 };
    const H = state.H || 2.591;
    return {
        cL,
        gap,
        halfSep,
        hx: holes.hx,
        hz: holes.hz,
        lugY: H * 0.5
    };
}

export function ensureTwinCableFlareState(phy) {
    if (!phy.twinCableFlare) {
        phy.twinCableFlare = {
            pitchA: 0,
            pitchB: 0,
            sepExtra: 0,
            peakSep: 0,
            peakPitch: 0,
            warned: false,
            gapWarned: false,
            active: false
        };
    }
    const st = phy.twinCableFlare;
    if (st.sepExtra == null) st.sepExtra = 0;
    if (st.peakSep == null) st.peakSep = 0;
    if (st.peakPitch == null) st.peakPitch = 0;
    if (st.gapWarned == null) st.gapWarned = false;
    return st;
}

/** Per-20ft CoG offset in that half's local frame (origin = geometric centre). */
export function twinHalfLocalCog(layout, deps) {
    const { THREE, state } = deps;
    const lay = layout || twinTwentyLayout(deps);
    const halfW = (state.W || 2.438) * 0.45;
    return new THREE.Vector3(
        THREE.MathUtils.clamp(state.cogX || 0, -lay.cL * 0.45, lay.cL * 0.45),
        state.cogY || 0,
        THREE.MathUtils.clamp(state.cogZ || 0, -halfW, halfW)
    );
}

/** Outer cable pick → that half's CoG lever (m). CoG toward junction → longer pry arm. */
export function twinOuterToCogLever(layout, deps) {
    const lay = layout || twinTwentyLayout(deps);
    const cx = twinHalfLocalCog(lay, deps).x;
    return Math.max(0.55, lay.hx - lay.halfSep + cx);
}

/** Target pry angle (rad) from unsupported mid-span — grows with lift-off. */
export function twinCableFlareTargetPitch(clearanceM, deps) {
    const { THREE } = deps;
    const layout = twinTwentyLayout(deps);
    const lever = twinOuterToCogLever(layout, deps);
    const rise = Math.max(0, clearanceM || 0);
    const raw = Math.atan2(rise * 1.25, lever);
    return THREE.MathUtils.clamp(raw, 0, 1.05);
}

export function makeTwinCogMarker(THREE, name, color) {
    const g = new THREE.Group();
    g.name = name;
    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 18, 18),
        new THREE.MeshBasicMaterial({ color: color, depthTest: false })
    );
    sphere.renderOrder = 999;
    sphere.name = name + '_Sphere';
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.24, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, depthTest: false })
    );
    ring.renderOrder = 999;
    const drop = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -1.6, 0),
            new THREE.Vector3(0, 1.6, 0)
        ]),
        new THREE.LineBasicMaterial({ color: color, depthTest: false })
    );
    drop.renderOrder = 998;
    g.add(sphere, ring, drop);
    g.userData.twinCog = true;
    return g;
}

/** Attach / sync one CoG gizmo per 20ft so each tips about its own mass centre. */
export function ensureTwinCogMarkers(deps) {
    const { THREE, state, activeCargoVisual, cogIndicatorGroup } = deps;
    if (!activeCargoVisual) return null;
    const boxA = activeCargoVisual.getObjectByName('Twin_20ft_A');
    const boxB = activeCargoVisual.getObjectByName('Twin_20ft_B');
    if (!boxA || !boxB) return null;
    let mA = boxA.getObjectByName('Twin_CoG_A');
    let mB = boxB.getObjectByName('Twin_CoG_B');
    if (!mA) {
        mA = makeTwinCogMarker(THREE, 'Twin_CoG_A', 0xfacc15);
        boxA.add(mA);
    }
    if (!mB) {
        mB = makeTwinCogMarker(THREE, 'Twin_CoG_B', 0xfbbf24);
        boxB.add(mB);
    }
    const local = twinHalfLocalCog(null, deps);
    mA.position.copy(local);
    mB.position.copy(local);
    const show = !(state.displayOptions && state.displayOptions.showCoG === false)
        && state.showCoGLabel !== false;
    mA.visible = show;
    mB.visible = show;
    if (cogIndicatorGroup) cogIndicatorGroup.visible = false;
    return { mA, mB, local };
}

export function clearTwinCogMarkers(deps) {
    const { activeCargoVisual } = deps;
    if (!activeCargoVisual) return;
    ['Twin_20ft_A', 'Twin_20ft_B'].forEach(n => {
        const box = activeCargoVisual.getObjectByName(n);
        if (!box) return;
        ['Twin_CoG_A', 'Twin_CoG_B'].forEach(cn => {
            const m = box.getObjectByName(cn);
            if (m) box.remove(m);
        });
    });
}
