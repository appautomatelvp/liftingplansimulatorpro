// @purpose: Lấy mẫu tiếp xúc dầm ngáng và tách xuyên rắn giữa dầm, kiện hàng, móc cẩu và thân cẩu

import { attachWorld } from './BeamSeedingAndAttach.js';
import { cargoComNow, writeCargoCom, cableIsBroken } from './HookTautSyncAndStateHelpers.js';
import { beamCollisionRadius, segmentEnds, beamSegments, closestOnSegments, craneSolids } from './CableEndComplianceAndBeamGeo.js';
import { boxExit, stopClosing, shoveBody, contactLocals } from './CargoContactsAndBridleBalance.js';
import { enforceBeamZeroCargoPenetration } from '../../../rigging/GearOnCargoSolidRestSolver.js';
import { resolveBeamBottomHardwarePadM } from '../../../core/CargoTarpAndBeamObstacleHelper.js';

export function beamContactSamples(b, nSegments, deps) {
    const { THREE, state, getLPBoundingSpan } = deps;
    const n = Math.max(2, nSegments || 6);
    if (b.axis !== 'frame') {
        const ends = segmentEnds(THREE, b);
        const pts = [];
        for (let i = 0; i <= n; i++) {
            pts.push(ends[0].clone().lerp(ends[1], i / n));
        }
        return pts;
    }
    const localX = new THREE.Vector3(1, 0, 0).applyQuaternion(b.q);
    const localZ = new THREE.Vector3(0, 0, 1).applyQuaternion(b.q);
    const span = getLPBoundingSpan();
    const halfX = (span.spanX || state.L || 6.0) * 0.5;
    const halfZ = (span.spanZ || state.W || 2.4) * 0.5;

    const c0 = b.x.clone().addScaledVector(localX, halfX).addScaledVector(localZ, halfZ);
    const c1 = b.x.clone().addScaledVector(localX, -halfX).addScaledVector(localZ, halfZ);
    const c2 = b.x.clone().addScaledVector(localX, -halfX).addScaledVector(localZ, -halfZ);
    const c3 = b.x.clone().addScaledVector(localX, halfX).addScaledVector(localZ, -halfZ);

    const pts = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        pts.push(c0.clone().lerp(c1, t));
        pts.push(c3.clone().lerp(c2, t));
    }
    const halfN = Math.max(1, Math.round(n * 0.4));
    for (let k = 1; k < halfN; k++) {
        const t = k / halfN;
        pts.push(c0.clone().lerp(c3, t));
        pts.push(c1.clone().lerp(c2, t));
    }
    return pts;
}

// Multi-sample rigid depenetration: beam segment cannot occupy cargo volume
export function depenetrateBeamFromCargo(b, maxPasses, deps) {
    const {
        THREE, state, phy, RIG, activeCargoVisual,
        beamCargoContactPad, supportY, pushOutOfCargoShellWorld,
        getRigSpec, cargoShellTopRaw
    } = deps;
    if (!b || !activeCargoVisual) return false;
    // v8.7.1: STS Direct roof clearance is owned solely by StsHeadblockAndTwistlock / StsTransformAuthority
    if (state.beamType === 'container_spreader' && (state.stsAttachMode || 'direct') !== 'cable') return false;
    if (state.beamType !== 'basket' && RIG && RIG.buildCompoundBeamCollider && RIG.resolveCompoundContact && phy.cargoPos) {
        const cargoCol = RIG.buildCompoundCargoCollider({ center: phy.cargoPos, quat: phy.cargoQuat, L: state.L || 6, W: state.W || 2.4, H: state.H || 2.6 });
        const isMtBeam = state.beamType === 'spatial8' || state.beamType === 'inline8' || state.beamType === 'inline4' || state.beamType === 'cascaded' || state.beamType === 'modular_truss';
        const beamCol = RIG.buildCompoundBeamCollider({ center: b.x, quat: b.q, spanX: (isMtBeam ? b.length : null) || b.len || state.beamLength || 6, beamHeight: Math.max(0.28, beamCargoContactPad(b) * 2), isHBeam: state.beamType === 'lifting_beam' || state.beamType === 'frame' });
        const satHit = RIG.resolveCompoundContact(beamCol, cargoCol);
        if (satHit.collided && satHit.penetrationM > 0.0005) {
            const satN = new THREE.Vector3(satHit.normal.x, satHit.normal.y, satHit.normal.z);
            const satPt = satHit.point ? new THREE.Vector3(satHit.point.x, satHit.point.y, satHit.point.z) : b.x.clone();
            b.x.addScaledVector(satN, satHit.penetrationM);
            if (b.v && b.w) stopClosing(b.v, b.w, b.x, satPt, satN, b.invMass, b.invI, b.q, deps);
        }
    }
    const restRad = resolveBeamBottomHardwarePadM(state, beamCargoContactPad(b) + 0.006);
    const sideRad = Math.max(restRad, Math.min(beamCollisionRadius(b), restRad + 0.04) + 0.008);
    let any = false;
    for (let pass = 0; pass < (maxPasses || 4); pass++) {
        const samples = beamContactSamples(b, 6, deps);
        let deepest = 0;
        let nHit = 0;
        const push = new THREE.Vector3();
        for (let oi = 0; oi < samples.length; oi++) {
            const p = samples[oi];
            const floor = supportY(p.x, p.z) + restRad;
            if (p.y < floor) {
                const dy = floor - p.y;
                push.add(new THREE.Vector3(0, dy, 0));
                nHit += 1;
                if (dy > deepest) deepest = dy;
                if (b.v && b.w) stopClosing(b.v, b.w, b.x, p, new THREE.Vector3(0, 1, 0), b.invMass, b.invI, b.q, deps);
            }
            const clearedRest = pushOutOfCargoShellWorld(p.clone(), restRad, false);
            let diff = clearedRest.clone().sub(p);
            if (diff.lengthSq() < 1e-10) {
                const clearedSide = pushOutOfCargoShellWorld(p.clone(), sideRad, false);
                diff = clearedSide.sub(p);
            }
            const depth = diff.length();
            if (depth < 1e-5) continue;
            push.add(diff);
            nHit += 1;
            if (depth > deepest) deepest = depth;
            if (b.v && b.w) stopClosing(b.v, b.w, b.x, p, diff.clone().multiplyScalar(1 / depth), b.invMass, b.invI, b.q, deps);
        }
        if (!nHit) break;
        any = true;
        const step = push.multiplyScalar(1 / Math.max(1, nHit));
        const mag = step.length();
        if (mag < 1e-5) break;
        b.x.addScaledVector(step.normalize(), Math.min(mag * 0.60, Math.max(0.025, deepest * 0.45)));
        if (b.v) {
            b.v.multiplyScalar(step.y > 0 ? 0.82 : 0.90);
            if (step.y > 0 && b.v.y < 0) b.v.y = 0;
            if (b.v.length() > 14.0) b.v.setLength(14.0);
        }
        if (b.w) { b.w.multiplyScalar(0.82); if (b.w.length() > 3.2) b.w.setLength(3.2); }
        if (!isFinite(b.x.x)) {
            b.x.set(phy.cargoPos.x, phy.cargoPos.y + 2, phy.cargoPos.z);
            if (b.v) b.v.set(0, 0, 0);
            break;
        }
        if (deepest < 0.002) break;
    }
    const spec = getRigSpec();
    const isMtSpan = state.beamType === 'spatial8' || state.beamType === 'inline8' || state.beamType === 'inline4' || state.beamType === 'cascaded' || state.beamType === 'modular_truss';
    const halfSpan = Math.max(0.4, ((isMtSpan ? b.length : null) || b.len || state.beamLength || 4) * 0.35);
    const axisDir = new THREE.Vector3(b.axis === 'z' ? 0 : 1, 0, b.axis === 'z' ? 1 : 0).applyQuaternion(b.q);
    const shell = Math.max(
        cargoShellTopRaw(b.x.x, b.x.z, spec),
        cargoShellTopRaw(b.x.x - axisDir.x * halfSpan, b.x.z - axisDir.z * halfSpan, spec),
        cargoShellTopRaw(b.x.x + axisDir.x * halfSpan, b.x.z + axisDir.z * halfSpan, spec)
    );
    const seatY = shell + resolveBeamBottomHardwarePadM(state, beamCargoContactPad(b));
    if (b.x.y < seatY) b.x.y = seatY;
    const gRest = enforceBeamZeroCargoPenetration(b, { state, phy, beamPadM: Math.max(0.14, beamCargoContactPad(b) + 0.005), beamHalfSpanM: halfSpan });
    const effSeatY = Math.max(seatY, Number.isFinite(gRest.roofTopY) ? gRest.roofTopY : -Infinity);
    const ups = (phy.cables || []).filter(c =>
        (c.role === 'upper' || c.role === 'hanger') && !cableIsBroken(c, state) && c.b && c.b.body === b
    );
    const uppersSlack = ups.length > 0 && ups.every(c => {
        const chord = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
        return chord < (c.L0 || 1) * 0.995;
    });
    const isStsCable = state.beamType === 'container_spreader' && (state.stsAttachMode || 'direct') === 'cable';
    const isLbDirectTop = state.beamType === 'lifting_beam' && (state.liftingBeamTopMode || 'bridle2') === 'direct_hook';
    const hoistingUp = !state.poseLock && ((phy.hoistSpeed || 0) > 0.01 || !!phy.autoHoistActive || (phy.hookTarget && phy.hookPos && phy.hookTarget.y > phy.hookPos.y + 0.05));
    const isMultiTier = (Number(b.tier) || 0) > 0 || /^(inline4|inline8|spatial8|cascaded)$/i.test(String(state.beamType || ''));
    if (uppersSlack && !isMultiTier && !isStsCable && !isLbDirectTop && !phy._nhomFreezeSpreader && !hoistingUp && b.x.y > effSeatY && b.x.y < effSeatY + 0.75) {
        b.x.y = effSeatY;
        if (b.v && b.v.y > 0) b.v.y = 0;
    }
    b.isRestingOnCargo = Boolean(gRest.resting || (uppersSlack && Math.abs(b.x.y - effSeatY) < 0.015));
    return any || b.isRestingOnCargo || gRest.clamped;
}

export function keepSolidsApart(invMass, invI, vCom, omega, deps) {
    const {
        THREE, state, phy,
        clampHookOutOfSolids, cargoCeilingUnderBeam, getRigSpec, isHoistLowering
    } = deps;
    const beams = phy.beams || [];
    const shoveCargo = (point, nrm, depth) => {
        const want = Math.min(Math.max(0, depth), 0.12);
        const com = cargoComNow(deps);
        com.addScaledVector(nrm, want);
        writeCargoCom(com, deps);
        stopClosing(vCom, omega, com, point, nrm, invMass, invI, phy.cargoQuat, deps);
    };
    const skipStsBeamCargo = state.beamType === 'container_spreader'
        && (
            (phy.groundClearance || 0) > 0.03
            || Math.abs(phy.hoistSpeed || 0) > 0.01
            || !!phy.autoHoistActive
            || (phy.twinCableFlare && (phy.twinCableFlare.active
                || (phy.twinCableFlare.pitchA || 0) > 0.02
                || (phy.twinCableFlare.pitchB || 0) > 0.02))
        );
    if (!skipStsBeamCargo) {
        beams.forEach(b => { depenetrateBeamFromCargo(b, 2, deps); });
    }
    for (let i = 0; i < beams.length; i++) {
        for (let k = i + 1; k < beams.length; k++) {
            const a = beams[i];
            const c = beams[k];
            const need = beamCollisionRadius(a) + beamCollisionRadius(c);
            beamSegments(a, deps).forEach(sa => beamSegments(c, deps).forEach(sc => {
                const hit = closestOnSegments(THREE, sa[0], sa[1], sc[0], sc[1]);
                const dist = hit.pa.distanceTo(hit.pb);
                if (!(dist < need) || dist < 1e-4) return;
                const nrm = hit.pb.clone().sub(hit.pa).multiplyScalar(1 / dist);
                const want = Math.min(need - dist, 0.06);
                const shareC = want * c.invMass / (a.invMass + c.invMass);
                a.x.addScaledVector(nrm, -(want - shareC));
                c.x.addScaledVector(nrm, shareC);
                stopClosing(a.v, a.w, a.x, hit.pa, nrm.clone().negate(), a.invMass, a.invI, a.q, deps);
                stopClosing(c.v, c.w, c.x, hit.pb, nrm, c.invMass, c.invI, c.q, deps);
            }));
        }
    }
    clampHookOutOfSolids();
    const hooks = [
        { c: phy.hookPos.clone().add(new THREE.Vector3(0, 0.34, 0)), r: 0.26 },
        { c: phy.hookPos.clone().add(new THREE.Vector3(0, -0.32, 0)), r: 0.16 }
    ];
    // v8.7.1: móc nằm trong headblock STS theo thiết kế — không đẩy móc ra khỏi ngáng STS
    const skipHookPush = (state.beamType === 'lifting_beam' && state.liftingBeamTopMode === 'direct_hook') || state.beamType === 'container_spreader';
    if (!skipHookPush) hooks.forEach(hk => {
        beams.forEach(b => beamSegments(b, deps).forEach(ends => {
            const axis = ends[1].clone().sub(ends[0]);
            const len2 = Math.max(1e-8, axis.lengthSq());
            const s = THREE.MathUtils.clamp(hk.c.clone().sub(ends[0]).dot(axis) / len2, 0, 1);
            const p = ends[0].clone().addScaledVector(axis, s);
            const gap = p.distanceTo(hk.c);
            const need = hk.r + beamCollisionRadius(b);
            if (gap >= need || gap < 1e-4) return;
            const pushDir = p.clone().sub(hk.c).multiplyScalar(1 / gap);
            if (pushDir.y < 0 && p.y <= cargoCeilingUnderBeam(p.x, p.z, getRigSpec()) + 0.05) {
                const loweringNow = (typeof isHoistLowering === 'function')
                    ? isHoistLowering()
                    : ((phy.hoistSpeed || 0) < -0.01 || !!phy._setDownActive);
                if (!loweringNow) {
                    phy.hookPos.y += (need - gap);
                    if (phy.hookTarget.y < phy.hookPos.y) phy.hookTarget.y = phy.hookPos.y;
                }
            } else {
                shoveBody(b, p, pushDir, need - gap, b.v, b.w, undefined, deps);
            }
        }));
    });
    craneSolids(state).forEach(box => {
        const center = new THREE.Vector3(box.c[0], box.c[1], box.c[2]);
        const half = box.h;
        contactLocals(deps).forEach(corner => {
            const p = corner.clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
            const hit = boxExit(THREE, p.clone().sub(center), half[0], half[1], half[2]);
            if (hit) shoveCargo(p, hit.n, hit.depth);
        });
        beams.forEach(b => {
            const rad = beamCollisionRadius(b);
            beamContactSamples(b, 8, deps).forEach(p => {
                const hit = boxExit(THREE, p.clone().sub(center), half[0] + rad, half[1] + rad, half[2] + rad);
                if (hit) shoveBody(b, p, hit.n, hit.depth, b.v, b.w, undefined, deps);
            });
        });
    });
}
