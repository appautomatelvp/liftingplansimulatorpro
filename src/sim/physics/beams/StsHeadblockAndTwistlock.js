// @purpose: Điều khiển bám Trolley của Headblock STS và khóa chốt Twistlock trực tiếp vào container

import { attachWorld } from './BeamSeedingAndAttach.js';
import { seatStsSpreaderToCargo } from './StsSpreaderSeating.js';
import { cableIsBroken, beamIsSuspended } from './HookTautSyncAndStateHelpers.js';
import { stsLockedYawRad, softLockYawQuat } from './StsYawAndTwinLayout.js';
import {
    resolveLiftDatumMode,
    solveLiftDatumFromCargoBottom,
    stepUniformSCurveLiftY,
    LIFT_DATUM_DEFAULTS
} from '../../../core/UnifiedLiftDatumSolver.js';
import { syncManualStsLandingAndSlack } from '../../../rigging/StsLandingPinAndSlackController.js';

/**
 * STS direct only: yellow spreader tracks the trolley as a headblock.
 * Cable mode skips this — 4-corner hang behaves like an H-beam spreader.
 */
export function enforceStsSpreaderAsHeadblock(frameDt, deps) {
    const { THREE, state, phy, RIG, isStsDirectAttach, cargoHoistRates, isHoistRising, supportY } = deps;
    if (state.beamType !== 'container_spreader') return;
    if (typeof isStsDirectAttach === 'function' ? !isStsDirectAttach()
        : (state.stsAttachMode || 'direct') === 'cable') return;
    const b = (phy.beams || [])[0];
    if (!b || !b.x) return;
    // Safety Interlock (v6.1): when STS Twistlocks are UNLOCKED (0 deg), hoisting lifts ONLY the empty spreader!
    if (state.stsTwistlocksLocked === false) {
        const H0 = state.H || 2.591;
        const gBase = (typeof supportY === 'function') ? supportY(phy.cargoPos?.x || 0, phy.cargoPos?.z || 0) : 0;
        if (phy.cargoPos && (phy.groundClearance || 0) <= 0.08) {
            phy.cargoPos.y = gBase + H0 * 0.5;
            if (phy.cargoVel) phy.cargoVel.set(0, 0, 0);
            phy.groundClearance = 0;
        }
        phy._stsPinsSnug = false;
        b.isRestingOnCargo = false;
        syncManualStsLandingAndSlack({ state, phy, beam: b, roofContactY: gBase + H0 + LIFT_DATUM_DEFAULTS.stsHalfHeightM, headblockGapM: LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM, dt: frameDt || 0.016 });
        return;
    }
    const dt = Math.max(1e-4, frameDt || 0.016);
    const rates = cargoHoistRates();
    const blendXZ = Math.min(1, 6 * dt);

    b.x.x = THREE.MathUtils.lerp(b.x.x, phy.hookPos.x, blendXZ);
    b.x.z = THREE.MathUtils.lerp(b.x.z, phy.hookPos.z, blendXZ);
    if (b.v) {
        b.v.x = THREE.MathUtils.lerp(b.v.x || 0, phy.hookVel ? phy.hookVel.x : 0, blendXZ);
        b.v.z = THREE.MathUtils.lerp(b.v.z || 0, phy.hookVel ? phy.hookVel.z : 0, blendXZ);
    }

    let maxLegOver = 0;
    (phy.cables || []).forEach(c => {
        if (c.role !== 'leg' || cableIsBroken(c, state) || !c.a || !c.b) return;
        const span = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
        maxLegOver = Math.max(maxLegOver, span - (c.L0 || 1));
    });

    const rising = (typeof isHoistRising === 'function')
        ? isHoistRising()
        : ((phy.hoistSpeed || 0) > 0.01 || (phy.hookVel && phy.hookVel.y > 0.02));
    if (rising || maxLegOver > 0.02) b.isRestingOnCargo = false;

    const groundY = (typeof supportY === 'function') ? supportY(b.x.x, b.x.z) : 0;
    const datumMode = resolveLiftDatumMode(state);
    const restDatum = solveLiftDatumFromCargoBottom({
        mode: datumMode, baseSupportY: groundY, targetLiftY: 0, cargoH: state.H || 2.591
    });
    const roofContactY = restDatum.spreaderCenterY ?? (groundY + (state.H || 2.591) + LIFT_DATUM_DEFAULTS.stsHalfHeightM);
    const stepSpeed = rising ? rates.up : rates.down;
    const desiredBeamY = Math.max(roofContactY, phy.hookPos.y - LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM);
    const nextBeamY = (RIG && RIG.computeStsHeadblockFollow)
        ? RIG.computeStsHeadblockFollow({
            hookPosY: phy.hookPos.y,
            beamY: b.x.y,
            roofContactY,
            maxSpeedMps: stepSpeed,
            dt
        })
        : desiredBeamY;
    const prevBeamY = b.x.y;
    b.x.y = nextBeamY;
    if (b.v) {
        const rawVy = (nextBeamY - prevBeamY) / dt;
        b.v.y = THREE.MathUtils.clamp(rawVy, -rates.down * 1.05, rates.up * 1.05);
    }

    (phy.cables || []).forEach(c => {
        if (c.role !== 'upper' || cableIsBroken(c, state)) return;
        const want = Math.max(0.12, Math.min(0.55, c.designL0 || state.upperSlingLength || 0.28));
        if (Math.abs((c.L0 || 0) - want) > 0.08) c.L0 = want;
    });
    syncManualStsLandingAndSlack({ state, phy, beam: b, roofContactY, headblockGapM: LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM, dt });
}

/**
 * STS direct twistlock couple — soft follow (lerp) so hoist is smooth, not giật.
 * Pins stay engaged; cargo rides with spreader without teleport snaps.
 */
export function enforceStsDirectTwistlockCouple(frameDt, deps) {
    const { THREE, state, phy, RIG, isStsDirectAttach, isHoistRising, isHoistLowering, supportY, cargoHoistRates } = deps;
    if (typeof isStsDirectAttach !== 'function' || !isStsDirectAttach()) {
        phy._stsPinsSnug = false;
        return;
    }
    if (state.poseLock) {
        seatStsSpreaderToCargo(deps);
        return;
    }
    const b = (phy.beams || [])[0];
    if (!b || !b.x) return;
    // Safety Interlock (v6.1): when STS Twistlocks are UNLOCKED (0 deg), hoisting lifts ONLY the empty spreader!
    if (state.stsTwistlocksLocked === false) {
        const H0 = state.H || 2.591;
        const gBase = (typeof supportY === 'function') ? supportY(phy.cargoPos?.x || 0, phy.cargoPos?.z || 0) : 0;
        if (phy.cargoPos && (phy.groundClearance || 0) <= 0.08) {
            phy.cargoPos.y = gBase + H0 * 0.5;
            if (phy.cargoVel) phy.cargoVel.set(0, 0, 0);
            phy.groundClearance = 0;
        }
        phy._stsPinsSnug = false;
        b.isRestingOnCargo = false;
        syncManualStsLandingAndSlack({ state, phy, beam: b, roofContactY: gBase + H0 + LIFT_DATUM_DEFAULTS.stsHalfHeightM, headblockGapM: LIFT_DATUM_DEFAULTS.stsHeadblockDropGapM, dt: frameDt || 0.016 });
        return;
    }

    const rising = (typeof isHoistRising === 'function')
        ? isHoistRising()
        : ((phy.hoistSpeed || 0) > 0.01
            || (phy.hookVel && phy.hookVel.y > 0.02)
            || (phy.hookTarget && phy.hookPos && phy.hookTarget.y > phy.hookPos.y + 0.03));
    const lowering = (typeof isHoistLowering === 'function')
        ? isHoistLowering()
        : ((phy.hoistSpeed || 0) < -0.01
            || !!phy._setDownActive
            || (phy.hookTarget && phy.hookPos && phy.hookTarget.y < phy.hookPos.y - 0.03));
    const clearance = phy.groundClearance || 0;
    const airborne = clearance > 0.08;
    const holdPins = airborne || rising || lowering || !!phy._stsPinsSnug;
    if (!holdPins && clearance < 0.08) {
        phy._stsPinsSnug = false;
        return;
    }

    const uppers = (phy.cables || []).filter(c => c.role === 'upper' && !cableIsBroken(c, state));
    const uppersTaut = uppers.some(c => {
        const chord = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
        return chord >= (c.L0 || 1) - 0.03 || (c.tensionT || 0) > 0.05 || (c._j || 0) > 1e-4;
    });

    b.isRestingOnCargo = false;
    const suspended = beamIsSuspended(b, deps) || uppersTaut || rising || lowering || airborne;
    const snugGround = clearance < 0.08 && (rising || uppersTaut);
    if (!holdPins && !suspended && !snugGround) {
        phy._stsPinsSnug = false;
        return;
    }

    if (!phy._stsPinsSnug) {
        (phy.cables || []).forEach(c => {
            if (c.role !== 'leg' || cableIsBroken(c, state)) return;
            const span = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
            c.L0 = Math.max(0.04, Math.min(0.12, span + 0.004));
            c.slack = false;
        });
        phy._stsPinsSnug = true;
    } else {
        (phy.cables || []).forEach(c => {
            if (c.role !== 'leg' || cableIsBroken(c, state)) return;
            const span = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
            if (span > (c.L0 || 0.06) + 0.10) {
                c.L0 = Math.min(0.12, span * 0.97);
            }
            c.slack = false;
        });
    }

    const H = state.H || 2.6;
    const L0 = state.L || 6.058;
    const groundBaseY = (typeof supportY === 'function')
        ? Math.max(supportY(b.x.x, b.x.z), supportY(b.x.x - L0 * 0.26, b.x.z), supportY(b.x.x + L0 * 0.26, b.x.z), supportY(b.x.x - L0 * 0.39, b.x.z), supportY(b.x.x + L0 * 0.39, b.x.z))
        : 0;
    const floorY = groundBaseY + H * 0.5;
    const datumMode = resolveLiftDatumMode(state);
    const ohfExtra = datumMode === 'sts_ohf' ? LIFT_DATUM_DEFAULTS.ohfStackHeightM : 0;
    const brokenCorners = (phy.cables || []).filter(c => c.role === 'leg' && cableIsBroken(c, state)).length;
    const yaw = stsLockedYawRad(deps);
    const pose = (RIG && RIG.solveStsDirectTwistlockPose)
        ? RIG.solveStsDirectTwistlockPose({
            beamPos: { x: b.x.x, y: b.x.y - ohfExtra, z: b.x.z }, cargoPos: phy.cargoPos, cargoDims: state,
            cogOffset: { x: state.cogX || 0, z: state.cogZ || 0 },
            yawRad: yaw, floorY: groundBaseY, brokenCorners
        })
        : { clampedBeamY: Math.max(floorY + 0.34, b.x.y - ohfExtra), cargoY: Math.max(floorY, b.x.y - ohfExtra - 0.34 - H * 0.5), clearance: Math.max(0, b.x.y - ohfExtra - 0.34 - H * 0.5 - floorY), quat: null, seatedOnDeck: false };
    b.x.y = pose.clampedBeamY + ohfExtra;
    const rates = (typeof cargoHoistRates === 'function') ? cargoHoistRates() : { up: 0.85, down: 0.85 };
    const dtSec = Math.max(1e-4, frameDt || (1 / 60));
    const prevCargoY = phy.cargoPos.y || (groundBaseY + H * 0.5);
    const stepped = stepUniformSCurveLiftY({
        currentLiftY: Math.max(0, prevCargoY - floorY),
        targetLiftY: Math.max(0, pose.cargoY - floorY),
        dt: dtSec,
        maxSpeedMps: (rising ? rates.up : rates.down) * 1.05,
        rampBandM: 0
    });
    const nextY = floorY + stepped.nextLiftY;

    if (nextY > prevCargoY - 0.002 || nextY < prevCargoY + 0.002
        || suspended || rising || lowering || snugGround) {
        phy.cargoPos.x = b.x.x;
        phy.cargoPos.z = b.x.z;
        phy.cargoPos.y = nextY;
        b.x.y = nextY + H * 0.5 + 0.34 + ohfExtra;
        phy.solverMaxOverrun = 0;

        if (phy.cargoVel) {
            const vy = THREE.MathUtils.clamp((nextY - prevCargoY) / dtSec, -rates.down * 1.05, rates.up * 1.05);
            phy.cargoVel.set(b.v ? b.v.x : 0, (lowering && vy > 0) ? 0 : vy, b.v ? b.v.z : 0);
        }
        if (phy.cargoOmega) phy.cargoOmega.set(0, 0, 0);

        if (pose.quat) {
            phy.cargoQuat.slerp(pose.quat, 0.25);
            b.q.slerp(pose.quat, 0.25);
        } else {
            softLockYawQuat(THREE, phy.cargoQuat, yaw, 0.0, 1.0);
            softLockYawQuat(THREE, b.q, yaw, 0.0, 1.0);
        }

        (phy.cables || []).forEach(c => {
            if (c.role !== 'leg' || cableIsBroken(c, state)) return;
            const span = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
            c.L0 = Math.max(0.04, Math.min(0.12, span));
            c.slack = false;
        });

        const actualClear = Math.max(0, nextY - (groundBaseY + H * 0.5));
        b.isRestingOnCargo = actualClear <= 0.02;
        phy.groundClearance = actualClear;
    }
}
