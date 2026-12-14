// @purpose: Pha 2 substep XPBD: tiếp xúc mặt đất/đà kê, tách vật rắn, tích lũy lực căng và giảm chấn

import {
    activeCogLocal,
    cargoComNow,
    writeCargoCom,
    spinQuat,
    cableIsBroken,
    cargoHasIntactLoadLegs,
    cargoAabbClearance
} from './HookTautSyncAndStateHelpers.js';
import { contactLocals } from './CargoContactsAndBridleBalance.js';
import { keepSolidsApart } from './BeamSolidDepenetration.js';

export function stepXpbdSubstepContactsAndDamping(ctx, deps) {
    const {
        THREE, state, phy, RIG, G_EARTH,
        supportY, supportNormal, cableInvMass, alphaFromTorque,
        simAudio, integrateBrokenCableStubs
    } = deps;
    const { dt, mass, invMass, invI, mu, slideCogX, cogY, slideCogZ, vCom, omega } = ctx;

    const contacts = contactLocals(deps);
    let minGap = Infinity;
    for (let pass = 0; pass < 2; pass++) {
        for (let s = 0; s < contacts.length; s++) {
            const comN = cargoComNow(deps);
            const wpt = contacts[s].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
            const gap = wpt.y - supportY(wpt.x, wpt.z);
            if (gap < minGap) minGap = gap;
            if (gap >= -1e-5) continue;
            const nrm = (typeof supportNormal === 'function')
                ? supportNormal(wpt.x, wpt.z)
                : new THREE.Vector3(0, 1, 0);
            const r = wpt.clone().sub(comN);
            const w = Math.max(1e-8, cableInvMass(r, nrm, phy.cargoQuat, invI, invMass));
            const penetration = Math.min(-gap / Math.max(0.15, nrm.y), 0.2);
            const lam = penetration / w;
            comN.addScaledVector(nrm, lam * invMass);
            spinQuat(THREE, phy.cargoQuat, alphaFromTorque(new THREE.Vector3().crossVectors(r, nrm.clone().multiplyScalar(lam)), phy.cargoQuat, invI));
            writeCargoCom(comN, deps);
            const vpt = vCom.clone().add(new THREE.Vector3().crossVectors(omega, r));
            const vn = vpt.dot(nrm);
            if (vn < -3.2) phy.pendingImpact = Math.max(phy.pendingImpact || 0, -vn);
            else if (vn < -0.22 && (phy.touchdownCooldown || 0) <= 0) {
                phy.touchdownCooldown = 18;
                if (simAudio) {
                    const contactSpeed = -vn;
                    const contactEnergy = 0.5 * mass * contactSpeed * contactSpeed;
                    simAudio.playImpact(contactSpeed, contactEnergy, 'touchdown');
                }
            }
            let jn = 0;
            if (vn < 0) {
                jn = -vn / w;
                vCom.addScaledVector(nrm, jn * invMass);
                omega.add(alphaFromTorque(new THREE.Vector3().crossVectors(r, nrm.clone().multiplyScalar(jn)), phy.cargoQuat, invI));
            }
            const vt = vCom.clone().add(new THREE.Vector3().crossVectors(omega, r));
            vt.addScaledVector(nrm, -vt.dot(nrm));
            const slip = vt.length();
            if (slip > 1e-5) {
                const t = vt.multiplyScalar(1 / slip);
                const wt = Math.max(1e-8, cableInvMass(r, t, phy.cargoQuat, invI, invMass));
                const limit = mu * Math.max(jn, (mass * G_EARTH * dt) / contacts.length);
                const jt = Math.min(slip / wt, limit);
                vCom.addScaledVector(t, -jt * invMass);
                omega.add(alphaFromTorque(new THREE.Vector3().crossVectors(r, t.clone().multiplyScalar(-jt)), phy.cargoQuat, invI));
            }
        }
    }
    if (minGap < 0.004) omega.multiplyScalar(Math.exp(-dt / 0.18));
    ctx.clearance = Math.min(ctx.clearance, minGap);

    keepSolidsApart(invMass, invI, vCom, omega, deps);

    let anyTautLeg = false;
    const grossLoadStepLimitT = ((phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : state.weight) + (phy.gearWeight || 1.0)) * 3.0;
    (phy.cables || []).forEach(c => {
        let stepT = (c._j > 1e-6 && !cableIsBroken(c, state)) ? (c._j / dt) / (1000 * G_EARTH) : 0;
        if (stepT > grossLoadStepLimitT) stepT = grossLoadStepLimitT;
        c._sum += stepT;
        c._n += 1;
        if (!c.slack && c.role === 'leg') anyTautLeg = true;
    });
    integrateBrokenCableStubs(dt, invMass, invI, vCom, omega);

    const hoistStopped = !phy.autoHoistActive && Math.abs(phy.hoistSpeed || 0) < 0.01 && (!phy.hookVel || phy.hookVel.y <= 0.01);
    if (anyTautLeg || hoistStopped) {
        const maxUpward = (phy.hookVel && phy.hookVel.y > 0.01)
            ? (phy.hookVel.y + 0.35)
            : 0.015;
        if (vCom.y > maxUpward) vCom.y = maxUpward;
    }
    if (minGap < 0.35 && vCom.y > 0.8) vCom.y = Math.min(vCom.y, Math.max(0.2, phy.hookVel.y + 0.2));
    const lowering = (phy.hoistSpeed || 0) < -0.01
        || (phy.hookTarget && phy.hookTarget.y < phy.hookPos.y - 0.02)
        || (phy.hookVel && phy.hookVel.y < -0.02);
    if (lowering && minGap < 0.35 && vCom.y > 0) vCom.y = 0;
    if (lowering && minGap < 0.20) {
        omega.multiplyScalar(Math.exp(-dt * 8));
        vCom.x *= Math.exp(-dt * 4);
        vCom.z *= Math.exp(-dt * 4);
    }

    const aabbClear = cargoAabbClearance(deps);
    const trulySeated = aabbClear < 0.06;
    const freeFallCut = !cargoHasIntactLoadLegs(deps) && aabbClear > 0.10;
    if (minGap < 0.02 && trulySeated && !freeFallCut) {
        if (vCom.y < 0) vCom.y = 0;
        if (lowering && vCom.y > 0) vCom.y = 0;
        const slip = Math.hypot(vCom.x, vCom.z);
        const hold = mu * G_EARTH * dt;
        if (slip > 1e-5) {
            const scale = Math.max(0, slip - hold) / slip;
            vCom.x *= scale;
            vCom.z *= scale;
        }
        if (Math.abs(phy.hoistSpeed || 0) < 0.01 && !phy.autoHoistActive) {
            const up = new THREE.Vector3(0, 1, 0).applyQuaternion(phy.cargoQuat);
            const tilt = Math.acos(THREE.MathUtils.clamp(up.y, -1, 1));
            if (tilt > 0.12 && Math.abs(vCom.y) < 0.15) {
                const rCogW = new THREE.Vector3(slideCogX, cogY, slideCogZ).applyQuaternion(phy.cargoQuat);
                const weightForce = new THREE.Vector3(0, -mass * G_EARTH, 0);
                const tauG = new THREE.Vector3().crossVectors(rCogW, weightForce);
                const align = new THREE.Vector3().crossVectors(up, new THREE.Vector3(0, 1, 0));
                tauG.addScaledVector(align, mass * G_EARTH * 0.25 * tilt);
                omega.add(alphaFromTorque(tauG, phy.cargoQuat, invI).multiplyScalar(dt));
            }
        }
        if (minGap < 0.008 && (!phy.hookVel || phy.hookVel.y <= 0.01)) {
            omega.multiplyScalar(Math.exp(-dt * 15.0));
            vCom.multiplyScalar(Math.exp(-dt * 15.0));
        }
    } else if (freeFallCut && vCom.y > 0) {
        vCom.y = 0;
    }

    const airborne = minGap > 0.08;
    const gearT = Math.max(0.2, phy.gearWeight || 1.0);
    const gearStubborn = THREE.MathUtils.clamp(Math.sqrt(gearT / 1.2), 0.75, 1.8);
    let upperLen = 2.5;
    const uppers = (phy.cables || []).filter(c => c.role === 'upper' && !cableIsBroken(c, state));
    if (uppers.length) {
        upperLen = uppers.reduce((s, c) => s + (c.L0 || 2.5), 0) / uppers.length;
    }
    const lenSwing = THREE.MathUtils.clamp(Math.sqrt(Math.max(0.8, upperLen) / 2.5), 0.85, 1.25);
    const cargoDamp = airborne ? Math.max(2.18, 2.28 / lenSwing) : 1.35;
    const planDamp = airborne ? (0.55 / lenSwing) : 0.75;
    omega.multiplyScalar(Math.exp(-dt * cargoDamp));
    vCom.x *= Math.exp(-dt * planDamp);
    vCom.z *= Math.exp(-dt * planDamp);
    if (airborne && RIG && RIG.applyNormalHoistTaglineImpulse) {
        RIG.applyNormalHoistTaglineImpulse({ state, phy, dt, invMass, vCom });
    }
    if (omega.length() > 2.8) omega.setLength(2.8);
    if (vCom.length() > 14.0) vCom.setLength(14.0);
    (phy.beams || []).forEach(b => {
        const beamWDamp = airborne
            ? (2.8 * gearStubborn / lenSwing)
            : (4.5 * gearStubborn);
        const beamPlanDamp = airborne ? (0.9 / lenSwing) : 1.2;
        b.w.multiplyScalar(Math.exp(-dt * beamWDamp));
        b.v.x *= Math.exp(-dt * beamPlanDamp);
        b.v.z *= Math.exp(-dt * beamPlanDamp);
        if (anyTautLeg || hoistStopped) {
            const maxBeamUpward = (phy.hookVel && phy.hookVel.y > 0.01)
                ? (phy.hookVel.y + 0.35)
                : 0.035;
            if (b.v.y > maxBeamUpward) b.v.y = maxBeamUpward;
        }
        if (b.w.length() > 3.2) b.w.setLength(3.2);
        if (b.v.length() > 14.0) b.v.setLength(14.0);
    });
    const r2 = activeCogLocal(deps).applyQuaternion(phy.cargoQuat);
    phy.cargoOmega.copy(omega);
    phy.cargoVel.copy(vCom).sub(new THREE.Vector3().crossVectors(omega, r2));
}
