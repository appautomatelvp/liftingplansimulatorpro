// @purpose: Hạ đặt ngáng cẩu STS Spreader lên kiện hàng (chốt Twistlock trực tiếp, Khung quá khổ OHF +2.0m hoặc treo cáp)
import { attachWorld } from './BeamSeedingAndAttach.js';
import { isStsOhfActive, OHF_STACK_HEIGHT_M } from '../../../core/OhfSpecs.js';
import { resolveLiftDatumMode, solveLiftDatumFromCargoBottom } from '../../../core/UnifiedLiftDatumSolver.js';
import { syncManualStsLandingAndSlack } from '../../../rigging/StsLandingPinAndSlackController.js';

/** Seats STS spreader onto cargo footprint (direct/OHF/cable/SL-HB65/SL-CHB65). */
export function seatStsSpreaderToCargo(deps) {
    const {
        THREE, state, phy, HOOK_MASTER_OFFSET_Y,
        STS_TWISTLOCK_FOOT_Y, STS_TWISTLOCK_TIP_BELOW,
        getRigSpec, isStsDirectAttach, stsSpreaderSizeIndependent,
        resolveStsFitToCargo, rebuildSpreaderVisuals,
        setSymmetricLugsFromDimensions, stsLockedYawRad, softLockYawQuat,
        cargoShellTopRaw, getLPBoundingSpan, cableIsBroken
    } = deps;
    if (state.beamType !== 'container_spreader') return false;
    if (phy._stsSeating) return false;
    phy._stsSeating = true;
    try {
        if ((state.stsFleetFamily === 'hook_beam' || state.stsFleetFamily === 'headblock')
            && typeof GFX !== 'undefined' && GFX?.SpecialtyMeshes?.seatQcSpecialAssemblyToCargo) {
            return GFX.SpecialtyMeshes.seatQcSpecialAssemblyToCargo({ ...deps, attachWorld: (end) => attachWorld(end, deps) });
        }
        const spec = (typeof getRigSpec === 'function') ? getRigSpec() : null;
        let b = (phy.beams || [])[0];
        const stsDirect = typeof isStsDirectAttach === 'function'
            ? isStsDirectAttach()
            : (state.stsAttachMode || 'direct') !== 'cable';

        // Linked direct only: auto-match telescopic size to cargo.
        // Cable / unlinked: never rewrite the operator's stsSizeFt.
        const sizeIndependent = (typeof stsSpreaderSizeIndependent === 'function')
            ? stsSpreaderSizeIndependent()
            : (state.stsSizeLinked === false || (state.stsAttachMode || 'direct') === 'cable');
        if (typeof resolveStsFitToCargo === 'function' && !state.stsTwinLift && !sizeIndependent) {
            const before = Number(state.stsSizeFt) || 40;
            const fit = resolveStsFitToCargo();
            if (fit.ft !== before && typeof rebuildSpreaderVisuals === 'function') {
                rebuildSpreaderVisuals();
                b = (phy.beams || [])[0];
            }
        }

        // Lug locals = ISO hole centres (same pitch as procedural feet / stamped roof holes).
        if (typeof setSymmetricLugsFromDimensions === 'function') {
            const prevElev = state.lugElevPreset;
            state.lugElevPreset = 'top';
            setSymmetricLugsFromDimensions();
            state.lugElevPreset = prevElev || 'top';
        }

        const yaw = (typeof stsLockedYawRad === 'function')
            ? stsLockedYawRad()
            : THREE.MathUtils.degToRad(state.cargoYawDeg || 0);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ'));
        if (phy.cargoQuat) softLockYawQuat(phy.cargoQuat, yaw, 0.0, 1.0);

        const ohfOn = isStsOhfActive(state);
        const cargoH = state.H || 2.591;
        const cargoBottomY = (phy.cargoPos ? phy.cargoPos.y : cargoH * 0.5) - cargoH * 0.5;
        const isoRoofY = cargoBottomY + cargoH;
        const roof = ohfOn ? isoRoofY : cargoShellTopRaw(phy.cargoPos.x, phy.cargoPos.z, spec);
        const datumMode = resolveLiftDatumMode(state);
        const datum = solveLiftDatumFromCargoBottom({
            mode: datumMode,
            baseSupportY: Math.max(0, roof - cargoH),
            targetLiftY: 0,
            cargoH,
            cableDropH: Math.max(0.8, state.lowerSlingLength || 2.0)
        });
        let beamY;
        if (stsDirect) {
            const ohfLift = ohfOn ? OHF_STACK_HEIGHT_M : 0;
            // v8.7.1: unify seated Y with datum.spreaderCenterY (roof + 0.34 + ohfLift) — 0mm conflict with roof authority
            beamY = datum.spreaderCenterY ?? (isoRoofY + 0.34 + ohfLift);
        } else {
            beamY = datum.spreaderCenterY ?? (roof + 0.28 + Math.max(0.8, state.lowerSlingLength || 2.0));
        }

        phy.hookPos.x = phy.cargoPos.x;
        phy.hookPos.z = phy.cargoPos.z;
        if (stsDirect) {
            phy.hookPos.y = beamY + 0.22;
        } else {
            // Cable physics = H-beam: hook high on taut upper bridle (not headblock gap).
            const upperL = Math.max(
                2.0,
                state.upperSlingLength
                    || (spec && (spec.recUpper || spec.topLeg))
                    || 4.0
            );
            let horizU = 0.55;
            if (typeof getLPBoundingSpan === 'function') {
                const sp = getLPBoundingSpan();
                horizU = Math.max(0.35, Math.hypot((sp.spanX || 0) / 2, (sp.spanZ || 0) / 2));
            } else if (spec && spec.horizU) {
                horizU = Math.max(0.35, spec.horizU);
            }
            const upperDrop = Math.sqrt(Math.max(0.25, upperL * upperL - horizU * horizU));
            const masterOff = (typeof HOOK_MASTER_OFFSET_Y === 'number') ? HOOK_MASTER_OFFSET_Y : -0.56;
            phy.hookPos.y = THREE.MathUtils.clamp(
                beamY + 0.14 + upperDrop - masterOff,
                beamY + 1.2,
                40.0
            );
        }
        phy.hookTarget.copy(phy.hookPos);
        if (phy.hoist?.kin) { phy.hoist.kin.copy(phy.hookPos); phy.hoist.vel?.set?.(0, 0, 0); phy.hoist.off?.set?.(0, 0, 0); phy.hoist.offLP?.set?.(0, 0, 0); }
        if (phy.hookVel) phy.hookVel.set(0, 0, 0);
        if (b && b.x) { b.x.set(phy.cargoPos.x, beamY, phy.cargoPos.z); if (b.q) b.q.copy(q); if (b.v) b.v.set(0, 0, 0); if (b.w) b.w.set(0, 0, 0); b.isRestingOnCargo = !!stsDirect; }

        // Snap pin attach XY onto cargo hole XY (kill residual plan offset).
        if (stsDirect && b && b.x) {
            let dx = 0;
            let dz = 0;
            let n = 0;
            (phy.cables || []).forEach(c => {
                if (c.role !== 'leg' || cableIsBroken(c)) return;
                const A = attachWorld(c.a, deps);
                const B = attachWorld(c.b, deps);
                dx += B.x - A.x;
                dz += B.z - A.z;
                n += 1;
            });
            if (n > 0) {
                b.x.x += dx / n;
                b.x.z += dz / n;
                phy.hookPos.x = b.x.x;
                phy.hookPos.z = b.x.z;
                phy.hookTarget.copy(phy.hookPos);
            }
            let directUpperSpan = 0;
            (phy.cables || []).forEach(c => {
                if (cableIsBroken(c)) return;
                if (c.role === 'leg') {
                    c.L0 = Math.max(0.04, Math.min(0.12, state.lowerSlingLength || 0.06));
                    c.designL0 = c.L0;
                    c.slack = false;
                } else if (c.role === 'upper') {
                    const span = attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps));
                    if (Number.isFinite(span) && span > 0.1) {
                        c.L0 = span; c.designL0 = span; c.slack = false;
                        if (span > directUpperSpan) directUpperSpan = span;
                        const up = state.gear?.uppers?.[c.index];
                        if (up) up.lengthM = span;
                    }
                }
            });
            if (directUpperSpan > 0.1) {
                state.upperSlingLength = directUpperSpan;
                state.slingLength = directUpperSpan;
            }
            phy._stsPinsSnug = true;
        } else if (!stsDirect && b && b.x) {
            // Cable hang: equalize 4 lower legs + upper bridle to live spans.
            const legSpans = [];
            (phy.cables || []).forEach(c => {
                if (c.role !== 'leg' || cableIsBroken(c)) return;
                legSpans.push({ c, span: attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps)) });
            });
            let maxLeg = 0;
            legSpans.forEach(row => { maxLeg = Math.max(maxLeg, row.span); });
            const wantLeg = Math.max(0.8, maxLeg + 0.05);
            legSpans.forEach(row => {
                const c = row.c;
                c.L0 = wantLeg;
                c.designL0 = wantLeg;
                c.slack = true;
                c._j = 0;
                const leg = state.gear && state.gear.legs && state.gear.legs[c.index];
                if (leg) {
                    leg.lengthM = wantLeg;
                    leg.userSet = true;
                    leg.broken = false;
                }
                if (state.heldCableL0) {
                    if (!state.heldCableL0.leg) state.heldCableL0.leg = [];
                    state.heldCableL0.leg[c.index] = wantLeg;
                }
            });
            if (legSpans.length) {
                state.lowerSlingLength = wantLeg;
                state.slingUserSet = true;
                state.holdCableLength = true;
            }

            const upSpans = [];
            (phy.cables || []).forEach(c => {
                if (c.role !== 'upper' || cableIsBroken(c)) return;
                upSpans.push({ c, span: attachWorld(c.a, deps).distanceTo(attachWorld(c.b, deps)) });
            });
            let maxUp = 0;
            upSpans.forEach(row => { maxUp = Math.max(maxUp, row.span); });
            const wantUp = Math.max(1.5, maxUp + 0.02);
            upSpans.forEach(row => {
                const c = row.c;
                c.L0 = wantUp;
                c.designL0 = wantUp;
                c.slack = false;
                c._j = 0;
                const up = state.gear && state.gear.uppers && state.gear.uppers[c.index];
                if (up) {
                    up.lengthM = wantUp;
                    up.userSet = true;
                }
                if (state.heldCableL0) {
                    if (!state.heldCableL0.upper) state.heldCableL0.upper = [];
                    state.heldCableL0.upper[c.index] = wantUp;
                }
            });
            if (upSpans.length) {
                state.upperSlingLength = wantUp;
                state.slingLength = wantUp;
            }

            if (Array.isArray(phy.breakHold)) {
                for (let i = 0; i < phy.breakHold.length; i++) phy.breakHold[i] = 0;
            }
            phy._stsPinsSnug = false;
            phy._stsCableTakeUp = true;
        }

        // v8.7.1: single visual sync authority lives in BeamRestAndVisuals.applyBeamVisuals (avoid duplicate writer)
        if (b && b.group && !stsDirect) {
            b.group.position.copy(b.x);
            b.group.quaternion.copy(b.q);
        }

        const inpHookY = document.getElementById('inp-hook-y');
        if (inpHookY) inpHookY.value = phy.hookPos.y.toFixed(2);
        const numHookY = document.getElementById('num-hook-y');
        if (numHookY) numHookY.value = phy.hookPos.y.toFixed(2);
        const lblHookY = document.getElementById('val-hook-y');
        if (lblHookY) lblHookY.textContent = phy.hookPos.y.toFixed(1) + 'm';
        if (stsDirect && b) syncManualStsLandingAndSlack({ state, phy, beam: b, roofContactY: beamY, dt: 1 / 60 });
        return true;
    } finally {
        phy._stsSeating = false;
    }
}
