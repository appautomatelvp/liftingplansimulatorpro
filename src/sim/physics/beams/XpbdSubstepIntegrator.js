// @purpose: Pha 1 substep XPBD: tích phân động lực kiện hàng/dầm ngáng và giải cáp Split-Impulse 8 lượt

import { attachWorld } from './BeamSeedingAndAttach.js';
import {
    cargoComNow,
    writeCargoCom,
    cableIsBroken,
    cargoHasIntactLoadLegs,
    lowerLegIsUnloadedByTopFailure,
    basketUsesKinematicPose,
    beamIsSuspended
} from './HookTautSyncAndStateHelpers.js';
import { stsLockedYawRad } from './StsYawAndTwinLayout.js';
import {
    endCompliance,
    endCompliancePos,
    pushEnd,
    kickEnd,
    endVelocity
} from './CableEndComplianceAndBeamGeo.js';
import { balanceBeamBridles } from './CargoContactsAndBridleBalance.js';
import { applyXpbdAsymmetricBeamRoll } from '../../../rigging/AsymmetricBeamCutTorqueSync.js';

export function stepXpbdSubstepBodiesAndCables(ctx, deps) {
    const {
        THREE, state, phy, RIG, G_EARTH,
        advanceHook, applyCargoAerodynamics, applyGyroscopicTerm,
        alignBasketBars, applyBeamAerodynamics, nominalSpreaderYawDeg,
        settleBeamsToUpperBridle, alphaFromTorque, isStsDirectAttach
    } = deps;
    const { dt, invMass, invI, slideCogX, cogY, slideCogZ, vCom, omega, stsDirectControlled } = ctx;

    if (stsDirectControlled && phy.hoist) {
        phy.hoist.vel.y = 0;
        phy.hoist.off.y = THREE.MathUtils.lerp(phy.hoist.off.y, 0, 0.45);
        phy.hoist.offLP.y = THREE.MathUtils.lerp(phy.hoist.offLP.y, 0, 0.45);
    }
    advanceHook(dt);

    const rCog = new THREE.Vector3(slideCogX, cogY, slideCogZ).applyQuaternion(phy.cargoQuat);
    const com = phy.cargoPos.clone().add(rCog);
    if (stsDirectControlled && !state.poseLock) {
        vCom.set(0, 0, 0);
        omega.set(0, 0, 0);
    } else {
        vCom.y -= G_EARTH * dt;
        applyCargoAerodynamics(dt, vCom, omega, invMass, invI, rCog);
        applyGyroscopicTerm(omega, phy.cargoQuat, invI, dt);
        const wLen = omega.length();
        if (wLen > 1e-7) phy.cargoQuat.premultiply(new THREE.Quaternion().setFromAxisAngle(omega.clone().multiplyScalar(1 / wLen), wLen * dt)).normalize();
        com.addScaledVector(vCom, dt);
        writeCargoCom(com, deps);
    }

    if (basketUsesKinematicPose(deps)) {
        alignBasketBars();
    } else if (stsDirectControlled) {
        (phy.beams || []).forEach(b => { b.v.y = 0; });
    } else {
        (phy.beams || []).forEach(b => {
            b.v.y -= G_EARTH * dt;
            const bs = b.v.length();
            if (bs > 0.05) b.v.addScaledVector(b.v, -Math.min(0.4, 0.08 * bs) * dt);
            applyBeamAerodynamics(dt, b);
            applyXpbdAsymmetricBeamRoll({ THREE, state, phy, dt });
            applyGyroscopicTerm(b.w, b.q, b.invI, dt);
            const lockYaw = state.hookSwivelEnabled === false
                || state.beamType === 'container_spreader';
            if (lockYaw) {
                const eul = new THREE.Euler().setFromQuaternion(b.q, 'YXZ');
                const wantYaw = state.beamType === 'container_spreader'
                    ? stsLockedYawRad(deps)
                    : THREE.MathUtils.degToRad(nominalSpreaderYawDeg());
                let dy = wantYaw - eul.y;
                while (dy > Math.PI) dy -= Math.PI * 2;
                while (dy < -Math.PI) dy += Math.PI * 2;
                const stiff = state.beamType === 'container_spreader' ? 18.0 : 5.5;
                b.w.y += dy * stiff * dt;
                b.w.y *= Math.exp(-dt * (state.beamType === 'container_spreader' ? 12.0 : 3.2));
            }
            const bw = b.w.length();
            if (bw > 1e-7) b.q.premultiply(new THREE.Quaternion().setFromAxisAngle(b.w.clone().multiplyScalar(1 / bw), bw * dt)).normalize();
            b.x.addScaledVector(b.v, dt);
        });
        settleBeamsToUpperBridle();
    }

    const axialImpulseCap = (end, dir) => {
        if (!end || end.kind === 'hook') return 1e8;
        let mass, quat, tensor, origin;
        if (end.kind === 'cargo') {
            mass = 1 / Math.max(1e-8, invMass);
            quat = phy.cargoQuat;
            tensor = invI;
            origin = cargoComNow(deps);
        } else if (end.body) {
            mass = end.body.mass;
            quat = end.body.q;
            tensor = end.body.invI;
            origin = end.body.x;
        } else return 1e8;
        const axis = dir ? dir.clone() : new THREE.Vector3(0, 1, 0);
        const rxn = new THREE.Vector3().crossVectors(attachWorld(end, deps).sub(origin), axis);
        const ang = alphaFromTorque(rxn, quat, tensor).length();
        const vCap = Math.max(10, (state.weight * 1000 + mass) * G_EARTH * dt * 2.5);
        const wCap = ang > 1e-6 ? 0.35 / ang : 1e8;
        const needed = (state.weight * 1000 + mass) * G_EARTH * dt * 1.45;
        return Math.max(Math.min(vCap, wCap), needed);
    };

    (phy.cables || []).forEach(c => { c._j = 0; c.slack = true; });
    for (let iter = 0; iter < 8; iter++) {
        balanceBeamBridles();
        (phy.cables || []).forEach(c => {
            if (cableIsBroken(c, state) || lowerLegIsUnloadedByTopFailure(c, state)
                || !c.a || !c.b || (c.a.kind === 'body' && !c.a.body) || (c.b.kind === 'body' && !c.b.body)) {
                c.slack = true;
                c._j = 0;
                return;
            }
            if (state.beamType === 'container_spreader' && typeof isStsDirectAttach === 'function' && isStsDirectAttach() && cargoHasIntactLoadLegs(deps)) {
                c.slack = false;
                c._j = 0;
                return;
            }
            const pA = attachWorld(c.a, deps);
            const pB = attachWorld(c.b, deps);
            const delta = pB.clone().sub(pA);
            const dist = delta.length();
            if (!(dist > 1e-4)) return;
            const n = delta.multiplyScalar(1 / dist);
            c.n = n.clone().negate();
            if (basketUsesKinematicPose(deps) && c.role === 'upper') {
                const bar = c.b && c.b.body;
                c.slack = dist < (c.L0 - 0.025) || !!(bar && bar.isRestingOnCargo);
                return;
            }
            const slackThresh = c.slack ? (c.L0 - 0.001) : (c.L0 - 0.004);
            if (dist < slackThresh) {
                c.slack = true;
                return;
            }
            const sep = n.dot(endVelocity(c.b, vCom, omega, deps)) - n.dot(endVelocity(c.a, vCom, omega, deps));
            const rawStretch = Math.max(0, dist - c.L0);
            const stsDirectLeg = c.role === 'leg'
                && state.beamType === 'container_spreader'
                && typeof isStsDirectAttach === 'function'
                && isStsDirectAttach()
                && rawStretch > 0.05;
            const stretch = Math.min(
                rawStretch,
                stsDirectLeg ? Math.min(0.028, 0.012 + rawStretch * 0.15) : 0.035
            );
            if (rawStretch > (phy.solverMaxOverrun || 0)) phy.solverMaxOverrun = rawStretch;
            const xpbdAlpha = (RIG && RIG.computeXpbdCableCompliance)
                ? RIG.computeXpbdCableCompliance(c, state, dt)
                : 0;
            const wSum = Math.max(1e-8, endCompliance(c.a, n, invMass, invI, deps) + endCompliance(c.b, n.clone().negate(), invMass, invI, deps) + xpbdAlpha);
            let j = (sep * 0.96) / wSum;
            const cap = Math.min(axialImpulseCap(c.a, n), axialImpulseCap(c.b, n.clone().negate()));
            if (j > cap) j = cap;
            if (c._j + j < 0) j = -c._j;
            c._j += j;
            const stsDirectPin = c.role === 'leg'
                && (typeof isStsDirectAttach === 'function')
                && isStsDirectAttach();
            const isLegUnderRestingBeam = !stsDirectPin
                && c.role === 'leg' && c.a && c.a.body
                && (c.a.body.isRestingOnCargo
                    || !beamIsSuspended(c.a.body, deps)
                    || (state.beamType === 'basket' && basketUsesKinematicPose(deps) && c.a.body._basketPathReady === false));
            kickEnd(c.a, n, j, invMass, invI, vCom, omega, deps);
            if (!isLegUnderRestingBeam) {
                kickEnd(c.b, n, -j, invMass, invI, vCom, omega, deps);
            }
            if (stretch > 1e-5) {
                const hoistStopped = !phy.autoHoistActive && Math.abs(phy.hoistSpeed || 0) < 0.01 && (!phy.hookVel || phy.hookVel.y <= 0.01);
                const stsSoft = !!stsDirectLeg;
                const corr = stretch * (hoistStopped
                    ? 0.28
                    : (stsSoft ? 0.32 : (rawStretch > 0.35 ? 0.35 : 0.92)));
                if (isLegUnderRestingBeam) {
                    const dl = corr / Math.max(1e-8, endCompliancePos(c.a, n, invMass, invI, deps));
                    pushEnd(c.a, n, dl, invMass, invI, deps);
                } else {
                    const wPos = Math.max(1e-8, endCompliancePos(c.a, n, invMass, invI, deps) + endCompliancePos(c.b, n.clone().negate(), invMass, invI, deps) + xpbdAlpha);
                    const dl = corr / wPos;
                    pushEnd(c.a, n, dl, invMass, invI, deps);
                    pushEnd(c.b, n, -dl, invMass, invI, deps);
                }
            }
            if (isLegUnderRestingBeam && c._j <= 1e-5 && stretch < 0.008) {
                c.slack = true;
                c._j = 0;
            } else {
                c.slack = c._j <= 1e-6 && dist < (c.L0 - 0.001);
            }
        });
    }
    if (basketUsesKinematicPose(deps)) {
        alignBasketBars();
    }
}
