// @purpose: Đồng bộ cao độ móc cẩu căng cáp và các hàm trợ giúp trọng tâm, trạng thái đứt cáp, treo dầm

import { attachWorld } from './BeamSeedingAndAttach.js';
import { isThreeTier, multiTierStructuralSep } from './MultiTierRiggingLayout.js';

export function syncHookToRigTaut(deps) {
    const {
        THREE, state, phy, HOOK_MASTER_OFFSET_Y,
        isStsDirectAttach, seatStsSpreaderToCargo, getRigSpec,
        getLPBoundingSpan, supportY, spanBase, customBeamMeshes, lowerPlanOffset
    } = deps;
    if (!state.poseLock && (phy.groundClearance || 0) > 0.05) return;
    // Direct STS only: twistlock seat. Cable STS uses the same bridle taut path as H-beam.
    if (state.beamType === 'container_spreader'
        && ((typeof isStsDirectAttach === 'function' && isStsDirectAttach())
            || state.stsFleetFamily === 'hook_beam' || state.stsFleetFamily === 'headblock')) {
        seatStsSpreaderToCargo();
        return;
    }
    const spec = getRigSpec();
    const { spanX, spanZ } = getLPBoundingSpan();
    const { beamType } = state;

    let worldLugY = 0;
    let peakLugY = -1e9;
    const count = Math.max(1, state.lugs.length);
    for (let i = 0; i < state.lugs.length; i++) {
        const p = state.lugs[i].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
        worldLugY += p.y;
        if (p.y > peakLugY) peakLugY = p.y;
    }
    worldLugY /= count;
    if (peakLugY < -1e8) peakLugY = (typeof supportY === 'function' ? supportY(0, 0) : 0) + (state.H || 2.6);

    let horizU = Math.max(0.35, spanX / 2);
    if (beamType === 'none') {
        const lug = spanBase();
        horizU = Math.max(0.35, Math.hypot(lug.spanX / 2, lug.spanZ / 2));
    } else if (beamType === 'basket') {
        const lug = spanBase();
        const halfX = Math.max(0.25, lug.spanX / 2);
        const halfZ = Math.max(0.20, lug.spanZ / 2);
        horizU = Math.max(0.35, Math.hypot(halfX, halfZ));
    } else if (beamType === 'frame' || (customBeamMeshes && customBeamMeshes[beamType])) {
        horizU = Math.max(0.35, Math.hypot(spanX / 2, spanZ / 2));
    }

    const legCables = (phy.cables || []).filter(c => c.role === 'leg');
    const upperCables = (phy.cables || []).filter(c => c.role === 'upper');
    const hangerCables = (phy.cables || []).filter(c => c.role === 'hanger');

    let lowerDropActual = spec.lowerDrop;
    if (legCables.length) {
        lowerDropActual = 0;
        legCables.forEach(c => {
            const hL = beamType === 'none' ? horizU : lowerPlanOffset(c.index || 0);
            const d = Math.sqrt(Math.max(0.04, c.L0 * c.L0 - hL * hL));
            if (d > lowerDropActual) lowerDropActual = d;
        });
    }

    let upperDropActual = 0;
    let beamStructuralSep = 0;
    if (beamType !== 'none') {
        upperDropActual = Math.max(0.2, spec.topDrop - (spec.mast || 0));
        if (upperCables.length) {
            upperDropActual = 0;
            upperCables.forEach(c => {
                const d = Math.sqrt(Math.max(0.04, c.L0 * c.L0 - horizU * horizU));
                if (d > upperDropActual) upperDropActual = d;
            });
        }

        if (beamType === 'spreader') beamStructuralSep = 0.44;
        else if (beamType === 'lifting_beam') beamStructuralSep = 0.48;
        else if (beamType === 'frame') beamStructuralSep = 0.36;
        else if (beamType === 'basket') beamStructuralSep = 0.28;
        else if (beamType === 'container_spreader') beamStructuralSep = 0.50;
        else if (beamType === 'cascaded' || beamType === 'modular_truss') {
            let hangerDrop = spec.mast || 1.0;
            if (hangerCables.length) {
                hangerDrop = Math.max(...hangerCables.map(c => c.L0));
            }
            beamStructuralSep = 0.44 + hangerDrop;
        } else {
            beamStructuralSep = isThreeTier(beamType)
                ? multiTierStructuralSep(beamType, phy.beams, spec.mast)
                : 0.44 + (spec.mast || 0);
        }
    }

    const lugBoreY = worldLugY + 0.12;
    const tautMasterY = (beamType === 'none')
        ? (lugBoreY + lowerDropActual)
        : (lugBoreY + lowerDropActual + beamStructuralSep + upperDropActual);

    const targetHookY = THREE.MathUtils.clamp(tautMasterY - HOOK_MASTER_OFFSET_Y, 2.8, 40.0);

    phy.hookPos.y = targetHookY;
    phy.hookTarget.y = targetHookY;
    phy.hookVel.set(0, 0, 0);

    const inpHookY = document.getElementById('inp-hook-y');
    if (inpHookY) inpHookY.value = targetHookY.toFixed(2);
    const numHookY = document.getElementById('num-hook-y');
    if (numHookY) numHookY.value = targetHookY.toFixed(2);
    const lblHookY = document.getElementById('val-hook-y');
    if (lblHookY) lblHookY.textContent = targetHookY.toFixed(1) + 'm';
}

export function activeCogLocal(deps) {
    const { THREE, state, phy } = deps;
    const sx = state.cogX + ((phy.oogState && phy.oogState.status === 'sliding') ? phy.oogState.localPos.x * 0.72 : 0);
    const sz = state.cogZ + ((phy.oogState && phy.oogState.status === 'sliding') ? phy.oogState.localPos.z * 0.72 : 0);
    return new THREE.Vector3(sx, state.cogY, sz);
}

export function cargoComNow(deps) {
    const { phy } = deps;
    return phy.cargoPos.clone().add(activeCogLocal(deps).applyQuaternion(phy.cargoQuat));
}

export function writeCargoCom(com, deps) {
    const { phy } = deps;
    phy.cargoPos.copy(com).sub(activeCogLocal(deps).applyQuaternion(phy.cargoQuat));
}

export function spinQuat(THREE, q, dth, maxAng) {
    const th = dth.length();
    if (!(th > 1e-10) || !isFinite(th)) return;
    const cap = maxAng == null ? 0.35 : maxAng;
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(dth.clone().multiplyScalar(1 / th), Math.min(th, cap))).normalize();
}

export function cableIsBroken(c, state) {
    if (c.role === 'leg') return !!(state.gear.legs && state.gear.legs[c.index] && state.gear.legs[c.index].broken);
    if (c.role === 'upper') return !!(state.gear.uppers && state.gear.uppers[c.index] && state.gear.uppers[c.index].broken);
    if (c.role === 'hanger') return !!(state.gear.hangers && state.gear.hangers[c.index] && state.gear.hangers[c.index].broken);
    if (c.role === 'extra') return !!((state.gear.extraCables || [])[c.index] && state.gear.extraCables[c.index].broken);
    return false;
}

export function lowerLegIsUnloadedByTopFailure(c, state) {
    return !!(c && c.role === 'leg'
        && state.beamType === 'frame'
        && state.gear && state.gear.uppers
        && state.gear.uppers[c.index]
        && state.gear.uppers[c.index].broken);
}

/** True while at least one lower leg can still carry the cargo. */
export function cargoHasIntactLoadLegs(deps) {
    const { state, phy } = deps;
    return (phy.cables || []).some(c =>
        c.role === 'leg'
        && !cableIsBroken(c, state)
        && !lowerLegIsUnloadedByTopFailure(c, state)
        && c.b && c.b.kind === 'cargo'
    );
}

/** Fused-body height of the geometric underside above the quay (m). */
export function cargoAabbClearance(deps) {
    const { state, phy, supportY } = deps;
    const H = state.H || 2.6;
    const sY = (typeof supportY === 'function')
        ? supportY(phy.cargoPos.x, phy.cargoPos.z)
        : 0;
    const bottom = phy.cargoPos.y - H * 0.5;
    return bottom - sY;
}

export function basketUsesKinematicPose(deps) {
    const { state, phy } = deps;
    return state.beamType === 'basket'
        && !!(phy.cables && phy.cables.length)
        && !(phy.cables || []).some(c => cableIsBroken(c, state));
}

export function beamIsSuspended(b, deps) {
    const { state, phy, isStsDirectAttach } = deps;
    if (!b) return true;
    // Basket bars resting on the cargo (or hanging with slack uppers) are NOT suspended
    if (b.isRestingOnCargo) return false;
    // Direct STS headblock or Direct-Hook H-Beam: always treated suspended unless pin failed.
    if (state.beamType === 'container_spreader'
        && typeof isStsDirectAttach === 'function' && isStsDirectAttach()) {
        return true;
    }
    if (state.beamType === 'lifting_beam' && state.liftingBeamTopMode === 'direct_hook'
        && !(phy.cables || []).some(c => c.role === 'upper' && cableIsBroken(c, state))) {
        return true;
    }
    const uppers = (phy.cables || []).filter(c => (c.role === 'upper' || c.role === 'hanger') && !cableIsBroken(c, state) && c.b && c.b.body === b);
    if (!uppers.length) return true;
    if (state.beamType === 'basket' && basketUsesKinematicPose(deps)) {
        return uppers.some(c => {
            const pa = attachWorld(c.a, deps);
            const pb = attachWorld(c.b, deps);
            return pa.distanceTo(pb) >= (c.L0 || 1) - 0.025;
        });
    }
    const anyTaut = uppers.some(c => {
        const pa = attachWorld(c.a, deps);
        const pb = attachWorld(c.b, deps);
        const chord = pa.distanceTo(pb);
        return !c.slack && (c._j > 1e-4 || chord >= (c.L0 || 1) - 0.02);
    });
    return anyTaut;
}
