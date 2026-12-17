// @purpose: Điều phối khung hình vật lý XPBD (substeps + khớp STS/H-Beam/Basket + OOG + RiggingPhysicsSolver)

import { attachWorld } from './BeamSeedingAndAttach.js';
import { syncCableRest } from './BeamRestAndVisuals.js';
import {
    cableIsBroken,
    cargoHasIntactLoadLegs,
    lowerLegIsUnloadedByTopFailure,
    basketUsesKinematicPose,
    beamIsSuspended
} from './HookTautSyncAndStateHelpers.js';
import { constrainStsSpreaderYaw } from './StsYawAndTwinLayout.js';
import {
    checkTwinHalfDetachment,
    stepTwinFallenHalves
} from './TwinHalfDetachmentPhysics.js';
import { stepStsTwinCableFlare } from './StsTwinCableFlareStep.js';
import {
    enforceStsSpreaderAsHeadblock,
    enforceStsDirectTwistlockCouple
} from './StsHeadblockAndTwistlock.js';
import { depenetrateBeamFromCargo } from './BeamSolidDepenetration.js';
import { stepXpbdSubstepBodiesAndCables } from './XpbdSubstepIntegrator.js';
import { stepXpbdSubstepContactsAndDamping } from './XpbdGroundAndDamping.js';
import { stepStructuralDeformation } from './StructuralDeformationStep.js';

export function runXpbdFrame(frameDt, deps) {
    const {
        THREE, state, phy, RIG, HOOK_MASTER_OFFSET_Y,
        inertiaInverseAboutCog, stepWindField, isStsDirectAttach, isHoistRising,
        supportY, alignBasketBars, resolveFlatRackFallenOogContacts,
        publishAeroTelemetry, publishHoistTelemetry,
        legSwl, noteCableSnap, initCableBreak
    } = deps;
    phy.rigLive = true;
    if ((phy.shockFrames || 0) > 0) phy.shockFrames -= 1;

    const speedHint = (phy.cargoVel ? phy.cargoVel.length() : 0)
        + (phy.hookVel ? phy.hookVel.length() * 0.5 : 0)
        + ((phy.beams || []).reduce((s, b) => s + (b.v ? b.v.length() : 0), 0) * 0.25);
    const perfLow = Boolean(!state.demoActive && state.renderPerf && state.renderPerf.level <= 1);
    let substeps = 20;
    if (state.demoActive || perfLow) substeps = 10;
    else if (speedHint < 0.08 && (phy.groundClearance || 0) < 0.12) substeps = 10;
    else if (speedHint < 0.35) substeps = 14;
    substeps = Math.max(8, substeps);
    const dt = frameDt / substeps;
    const activeWeightT = phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : state.weight;
    const mass = Math.max(80, activeWeightT * 1000);
    const invMass = 1 / mass;
    const { L, W, H, cogX, cogY, cogZ } = state;
    const slideCogX = cogX + ((phy.oogState && phy.oogState.status === 'sliding') ? phy.oogState.localPos.x * 0.72 : 0);
    const slideCogZ = cogZ + ((phy.oogState && phy.oogState.status === 'sliding') ? phy.oogState.localPos.z * 0.72 : 0);
    const invI = inertiaInverseAboutCog(mass, L, W, H, slideCogX, cogY, slideCogZ);
    const mu = (RIG && RIG.resolveNormalHoistFriction)
        ? RIG.resolveNormalHoistFriction(state, phy)
        : (state.groundId === 'soil' ? 0.62 : (state.groundId === 'rough' ? 0.48 : 0.5));
    (phy.cables || []).forEach(c => { c._sum = 0; c._n = 0; });

    syncCableRest(false, deps);
    stepWindField(frameDt);

    const rCog0 = new THREE.Vector3(slideCogX, cogY, slideCogZ).applyQuaternion(phy.cargoQuat);
    const vCom = phy.cargoVel.clone().add(new THREE.Vector3().crossVectors(phy.cargoOmega, rCog0));
    const omega = phy.cargoOmega.clone();

    const stsDirectControlled = state.beamType === 'container_spreader'
        && typeof isStsDirectAttach === 'function'
        && isStsDirectAttach()
        && cargoHasIntactLoadLegs(deps);

    const xpbdCtx = { dt, mass, invMass, invI, mu, slideCogX, cogY, slideCogZ, vCom, omega, stsDirectControlled, clearance: Infinity };
    for (let step = 0; step < substeps; step++) {
        stepXpbdSubstepBodiesAndCables(xpbdCtx, deps);
        stepXpbdSubstepContactsAndDamping(xpbdCtx, deps);
    }
    const clearance = xpbdCtx.clearance;

    (phy.cables || []).forEach(c => { c.tensionT = c._n ? c._sum / c._n : 0; });
    const stsDirectNow = (typeof isStsDirectAttach === 'function') && isStsDirectAttach() && !state.autonomousSandboxMode;
    if (state.beamType === 'container_spreader' && !state.autonomousSandboxMode) enforceStsSpreaderAsHeadblock(frameDt, deps);
    if (stsDirectNow) {
        enforceStsDirectTwistlockCouple(frameDt, deps);
        if (RIG && RIG.populateStsDirectTensions) {
            const clrNow = (phy.groundClearance || 0) > 0.015 || (typeof isHoistRising === 'function' && isHoistRising());
            RIG.populateStsDirectTensions(phy.cables, state.weight || 0, phy.gearWeight || 9.5, clrNow);
        }
    }
    if (state.beamType === 'lifting_beam' && RIG && RIG.solveHBeamDirectCoupling) {
        const topM = state.liftingBeamTopMode || 'bridle2';
        const botM = state.liftingBeamBottomMode || 'cable';
        const b0 = (phy.beams || [])[0];
        if (b0 && (topM === 'direct_hook' || botM === 'direct')) {
            const gY = (typeof supportY === 'function') ? supportY(b0.x.x, b0.x.z) : 0;
            const upOk = !(phy.cables || []).some(c => c.role === 'upper' && cableIsBroken(c, state));
            if (topM === 'direct_hook' && upOk) {
                b0.x.x = THREE.MathUtils.lerp(b0.x.x, phy.hookPos.x, 0.5);
                b0.x.z = THREE.MathUtils.lerp(b0.x.z, phy.hookPos.z, 0.5);
            }
            const yawR = THREE.MathUtils.degToRad(state.cargoYawDeg || 0);
            const sol = RIG.solveHBeamDirectCoupling({
                beamPos: b0.x, beamQuat: b0.q, hookPos: phy.hookPos, cargoPos: phy.cargoPos,
                cargoDims: state, cogOffset: { x: state.cogX || 0, z: state.cogZ || 0 }, yawRad: yawR,
                floorY: gY, topMode: upOk ? topM : 'bridle2', bottomMode: botM, masterOffsetY: HOOK_MASTER_OFFSET_Y
            });
            if (topM === 'direct_hook' && upOk) b0.x.y = sol.nextBeamY;
            if (botM === 'direct' && !state.poseLock && (beamIsSuspended(b0, deps) || (phy.groundClearance || 0) > 0.05 || sol.clearance > 0.02)) {
                phy.cargoPos.x = b0.x.x; phy.cargoPos.z = b0.x.z; phy.cargoPos.y = sol.cargoY;
                phy.cargoQuat.slerp(sol.quat, 0.25); b0.q.slerp(sol.quat, 0.25);
                phy.groundClearance = sol.clearance; b0.isRestingOnCargo = sol.seatedOnDeck;
            }
        }
    }
    constrainStsSpreaderYaw(frameDt, deps);

    if ((phy.groundClearance || 0) > 0.08) {
        (phy.cables || []).forEach(c => {
            if (c.role !== 'leg' || cableIsBroken(c, state) || lowerLegIsUnloadedByTopFailure(c, state)) return;
            const span = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
            if (span >= (c.L0 || 1) - 0.04 || (c.tensionT || 0) > 0.05) {
                c.slack = false;
                if ((c.tensionT || 0) < 0.08) c.tensionT = Math.max(c.tensionT || 0, 0.12);
            }
        });
    }

    const stsBusy = state.beamType === 'container_spreader'
        && (stsDirectNow || (phy.hoistSpeed || 0) > 0.01 || (phy.hoistSpeed || 0) < -0.01
            || !!phy.autoHoistActive || (phy.groundClearance || 0) > 0.04
            || (phy.twinCableFlare && (phy.twinCableFlare.active
                || (phy.twinCableFlare.pitchA || 0) > 0.02 || (phy.twinCableFlare.pitchB || 0) > 0.02)));
    const lbDirectBusy = state.beamType === 'lifting_beam' && (state.liftingBeamBottomMode || 'cable') === 'direct' && (phy.groundClearance || 0) > 0.02;
    if (!stsBusy && !lbDirectBusy && (state.beamType !== 'basket' || (phy.groundClearance || 0) <= 0.05)) {
        (phy.beams || []).forEach(b => depenetrateBeamFromCargo(b, state.beamType === 'basket' ? 6 : 10, deps));
    }
    if (!stsDirectNow) {
        (phy.cables || []).forEach((c) => {
            if (!c || cableIsBroken(c, state) || !(c.L0 > 0.25)) return;
            const pA = attachWorld(c.a, deps), pB = attachWorld(c.b, deps);
            c._liveA = c._liveA ? c._liveA.copy(pA) : pA.clone();
            c._liveB = c._liveB ? c._liveB.copy(pB) : pB.clone();
            if (pA.distanceTo(pB) < c.L0 * 0.995) { c.tensionT = 0; c.slack = true; }
        });
    }
    if (basketUsesKinematicPose(deps)) {
        alignBasketBars();
        if ((phy.groundClearance || 0) <= 0.05) {
            (phy.beams || []).forEach(b => depenetrateBeamFromCargo(b, 2, deps));
        }
        (phy.cables || []).forEach(c => {
            const pA = attachWorld(c.a, deps);
            const pB = attachWorld(c.b, deps);
            const dir = pA.clone().sub(pB);
            if (dir.lengthSq() > 1e-6) c.n = dir.normalize();
        });
        const barShareT = ((phy.massBreakdown ? phy.massBreakdown.beamMassT : 0.25) || 0.25) * 0.25;
        (phy.cables || []).forEach(cUp => {
            if (cUp.role !== 'upper') return;
            const cLeg = (phy.cables || []).find(cl => cl.role === 'leg' && cl.index === cUp.index);
            if (!cLeg || cableIsBroken(cUp, state) || cableIsBroken(cLeg, state)) {
                cUp.tensionT = 0;
                cUp.slack = true;
                return;
            }
            const cosPlay = Math.max(0.55, cUp.n && cLeg.n ? Math.abs(cUp.n.dot(cLeg.n)) : 0.92);
            cUp.slack = cLeg.slack;
            cUp.tensionT = cLeg.slack ? 0 : (cLeg.tensionT + barShareT) / cosPlay;
        });
    }

    let comp = 0;
    let compN = 0;
    const topBeam = phy.beams && phy.beams.length ? phy.beams[0] : null;
    const beamAxisVec = topBeam
        ? new THREE.Vector3(topBeam.axis === 'z' ? 0 : 1, 0, topBeam.axis === 'z' ? 1 : 0).applyQuaternion(topBeam.q).normalize()
        : null;
    (phy.cables || []).forEach(c => {
        if (c.role !== 'upper' || !(c.tensionT > 0.05) || !c.n) return;
        const axialProj = beamAxisVec ? Math.abs(c.n.dot(beamAxisVec)) : Math.sqrt(Math.max(0, 1 - c.n.y * c.n.y));
        comp += c.tensionT * axialProj;
        compN += 1;
    });
    phy.beamCompression = compN ? comp / compN : 0;
    phy.groundClearance = isFinite(clearance) ? Math.max(0, clearance) : 0;

    if (phy.oogState && (phy.oogState.status === 'falling' || phy.oogState.status === 'grounded')) {
        resolveFlatRackFallenOogContacts(frameDt);
        resolveFlatRackFallenOogContacts(frameDt);
    }
    publishAeroTelemetry();
    publishHoistTelemetry();
    stepStructuralDeformation(frameDt, deps);
    stepStsTwinCableFlare(frameDt, deps);
    checkTwinHalfDetachment(deps);
    stepTwinFallenHalves(frameDt, deps);

    const rigSolver = (typeof window !== 'undefined' && window.RIG && window.RIG.RiggingPhysicsSolver)
        ? window.RIG.RiggingPhysicsSolver
        : ((RIG && RIG.RiggingPhysicsSolver) ? RIG.RiggingPhysicsSolver : null);
    if (rigSolver && state.rigSolver && state.rigSolver.enabled !== false) {
        try {
            rigSolver.evaluate(phy, state, {
                legSwl,
                attachWorld: end => attachWorld(end, deps),
                cableIsBroken: c => cableIsBroken(c, state),
                breakCable: (cable, frac) => {
                    if (typeof noteCableSnap === 'function') {
                        noteCableSnap(
                            cable,
                            `Zone-3 MBL snap ${cable.role || 'leg'}${(cable.index != null) ? (' #' + (cable.index + 1)) : ''}: T ≥ MBL (cascade Kdyn≥2).`,
                            frac || 0.5
                        );
                    } else if (typeof initCableBreak === 'function') {
                        initCableBreak(cable, frac || 0.5);
                    }
                }
            });
        } catch (e) { /* Non-fatal evaluation guard */ }
    }
}
