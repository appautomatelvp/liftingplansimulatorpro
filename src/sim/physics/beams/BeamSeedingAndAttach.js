// @purpose: Khởi tạo vị trí dầm ngáng từ tư thế động học, tọa độ gắn thế giới và cáp bổ sung

import { tierFloorY } from './MultiTierRiggingLayout.js';

export function seedBeamsFromKinematic(deps) {
    const {
        THREE, state, phy, HOOK_MASTER_OFFSET_Y,
        clampBeamAboveCargoRoof, alignBasketBars, isStsDirectAttach,
        seatStsSpreaderToCargo, supportY, kinematicRigPose,
        cargoCeilingUnderBeam, depenetrateBeamFromCargo, settleBeamsToUpperBridle
    } = deps;
    if (!phy.beams || !phy.beams.length) return;
    // Nhớm cáp freeze: keep XY pose, but NEVER allow the beam through the roof (STS direct stays flush 0mm).
    if (phy._nhomFreezeSpreader && state.poseLock) {
        const stsDir = state.beamType === 'container_spreader' && typeof isStsDirectAttach === 'function' && isStsDirectAttach();
        phy.beams.forEach(b => {
            if (b.v) b.v.set(0, 0, 0);
            if (b.w) b.w.set(0, 0, 0);
            if (!stsDir) clampBeamAboveCargoRoof(b);
        });
        return;
    }
    if (state.beamType === 'basket') {
        alignBasketBars();
        return;
    }
    // Direct twistlock: seat as STS headblock. Cable hang: same kinematic path as H-beam.
    if (state.beamType === 'container_spreader'
        && ((typeof isStsDirectAttach === 'function' && isStsDirectAttach())
            || state.stsFleetFamily === 'hook_beam' || state.stsFleetFamily === 'headblock')
        && typeof seatStsSpreaderToCargo === 'function') {
        seatStsSpreaderToCargo();
        return;
    }
    if (state.beamType === 'lifting_beam' && (state.liftingBeamBottomMode === 'direct' || state.liftingBeamTopMode === 'direct_hook')) {
        const b0 = (phy.beams || [])[0];
        if (b0 && state.liftingBeamBottomMode === 'direct') {
            const roof = (typeof supportY === 'function' ? supportY(phy.cargoPos.x, phy.cargoPos.z) : 0) + (state.H || 2.591);
            b0.x.set(phy.cargoPos.x, roof + 0.34, phy.cargoPos.z);
            b0.q.copy(phy.cargoQuat || new THREE.Quaternion());
            b0.isRestingOnCargo = true;
            if (state.liftingBeamTopMode === 'direct_hook') {
                const mOff = (typeof HOOK_MASTER_OFFSET_Y === 'number') ? HOOK_MASTER_OFFSET_Y : -0.56;
                phy.hookPos.set(b0.x.x, b0.x.y + 0.44 - mOff, b0.x.z);
                phy.hookTarget.copy(phy.hookPos);
            }
            return;
        }
    }
    const rig = kinematicRigPose();
    phy.beams.forEach(b => {
        b.x.copy(b.origin.clone().applyQuaternion(rig.frameQ).add(rig.spreaderPos));
        b.q.copy(rig.frameQ);
        b.v.copy(rig.anchorVel);
        b.w.set(0, 0, 0);
        const floorY = tierFloorY(b, cargoCeilingUnderBeam(b.x.x, b.x.z, rig.spec, b), state.beamType);
        if (rig.clamped || b.x.y < floorY + 0.02) {
            b.x.y = floorY;
            b.isRestingOnCargo = true;
        } else {
            b.isRestingOnCargo = false;
        }
        depenetrateBeamFromCargo(b, 4);
    });
    settleBeamsToUpperBridle();
}

export function attachWorld(end, deps) {
    const { THREE, state, phy, HOOK_MASTER_OFFSET_Y, dualHookOffsetX, isStsDirectAttach } = deps;
    if (!end) return new THREE.Vector3();
    if (end.kind === 'hook') {
        const dual = (state.hookCount || 1) >= 2 && state.beamType !== 'container_spreader';
        const ox = dual ? dualHookOffsetX((end.index || 0) === 1 ? -1 : 1) : 0;
        return new THREE.Vector3(
            phy.hookPos.x + ox,
            phy.hookPos.y + HOOK_MASTER_OFFSET_Y,
            phy.hookPos.z
        );
    }
    if (end.kind === 'cargo') {
        const i = end.index || 0;
        // Detached twin 20ft: lug rides with the free-falling half, not the fused COM.
        const fallenHalf = (phy.twinFallen && (
            (i === 1 || i === 2) ? phy.twinFallen.A
                : (i === 0 || i === 3) ? phy.twinFallen.B
                    : null
        )) || null;
        if (fallenHalf && fallenHalf.x && fallenHalf.q) {
            const loc = (fallenHalf.lugLocal && fallenHalf.lugLocal[i])
                ? fallenHalf.lugLocal[i].clone()
                : new THREE.Vector3(
                    (i === 0 || i === 3 ? 1 : -1) * ((fallenHalf.half && fallenHalf.half.hx) || 2.9),
                    (fallenHalf.half && fallenHalf.half.hy) || ((state.H || 2.591) * 0.5),
                    (i === 0 || i === 1 ? 1 : -1) * ((fallenHalf.half && fallenHalf.half.hz) || 1.1)
                );
            const ring = loc.applyQuaternion(fallenHalf.q).add(fallenHalf.x);
            const n = new THREE.Vector3(0, 1, 0).applyQuaternion(fallenHalf.q).normalize();
            const stsDirect = typeof isStsDirectAttach === 'function' && isStsDirectAttach();
            if (!stsDirect) ring.addScaledVector(n, 0.12);
            return ring;
        }
        const lug = state.lugs[i];
        if (!lug) return phy.cargoPos.clone();
        const n = state.lugNormals[i] ? state.lugNormals[i].clone() : new THREE.Vector3(0, 1, 0);
        if (n.lengthSq() < 0.25) n.set(0, 1, 0);
        n.normalize().applyQuaternion(phy.cargoQuat);
        const ring = lug.clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
        if (phy.cornerSag && phy.cornerSag[i]) ring.y -= phy.cornerSag[i];
        const directPin = (typeof isStsDirectAttach === 'function' && isStsDirectAttach())
            || (state.beamType === 'lifting_beam' && state.liftingBeamBottomMode === 'direct');
        if (!directPin) ring.addScaledVector(n, 0.12);
        return ring;
    }
    if (!end.body) return new THREE.Vector3();
    return end.local.clone().applyQuaternion(end.body.q).add(end.body.x);
}

export function holdCableLengths(deps) {
    const { state, phy } = deps;
    state.holdCableLength = true;
    if (!state.heldCableL0) state.heldCableL0 = { upper: [], leg: [], hanger: [] };
    (phy.cables || []).forEach(c => {
        if (!state.heldCableL0[c.role]) state.heldCableL0[c.role] = [];
        if (state.heldCableL0[c.role][c.index] == null) state.heldCableL0[c.role][c.index] = c.L0;
    });
}

export function preserveOtherCables(deps) {
    const { state } = deps;
    if (state.rigFit === 'auto') {
        state.holdCableLength = false;
        state.heldCableL0 = null;
    } else holdCableLengths(deps);
}

export function pickSpreaderPos(memberId, off, deps) {
    const { THREE, state, memberSpec, cascadedTopOffsetY } = deps;
    const spec = memberSpec(memberId);
    if (!spec) return null;
    const type = state.beamType;
    const topId = type === 'modular_truss' ? 'truss' : 'top';
    if ((type === 'cascaded' || type === 'modular_truss') && (memberId === 'top' || memberId === 'truss')) {
        const yTop = (typeof cascadedTopOffsetY === 'function')
            ? cascadedTopOffsetY()
            : Math.max(type === 'modular_truss' ? 1.25 : 1.40, (state.hangerSlingLength || 2) + 0.40);
        return new THREE.Vector3(off, yTop, 0);
    }
    if ((type === 'cascaded' || type === 'modular_truss') && memberId === 'lowPlus') {
        const top = memberSpec(topId);
        return new THREE.Vector3(top ? top.a : 0, 0, off);
    }
    if ((type === 'cascaded' || type === 'modular_truss') && memberId === 'lowMinus') {
        const top = memberSpec(topId);
        return new THREE.Vector3(top ? top.b : 0, 0, off);
    }
    if (spec.axis === 'z') return new THREE.Vector3(0, 0, off);
    return new THREE.Vector3(off, 0, 0);
}

export function placeExtraPicks(deps) {
    const { memberCatalog, memberStore, addPickMark } = deps;
    memberCatalog().forEach(m => {
        const picks = memberStore(m.id).picks || [];
        picks.forEach(p => {
            const pos = pickSpreaderPos(m.id, p.off || 0, deps);
            if (!pos) return;
            addPickMark(pos.x, pos.y + 0.12, pos.z, m.id);
        });
    });
}

export function appendUserCables(plan, deps) {
    const { state, memberSpec, endOf } = deps;
    const bodies = plan.bodies || [];
    (state.gear.extraCables || []).forEach((ex, i) => {
        const spec = memberSpec(ex.memberId);
        if (!spec) return;
        const body = bodies.find(b => b.id === ex.memberId || (b.members && b.members.indexOf(ex.memberId) >= 0));
        if (!body) return;
        const off = ex.off || 0;
        const local = spec.axis === 'z' ? [0, 0.08, off] : [off, 0.08, 0];
        const a = endOf('body', body.id, local[0], local[1], local[2]);
        const b = ex.to === 'cargo' ? endOf('cargo', null, 0, 0, 0, ex.lug || 0) : endOf('hook');
        plan.cables.push({ role: 'extra', index: i, a: a, b: b });
    });
}
