/**
 * physics/beams_seed — seed beams, cable graph, contacts
 * Split from legacy god-file (strangler Phase 2 + Wave 7). Shared scope via assemble.
 */
        const _beamsDeps = {
            get THREE() { return THREE; },
            get state() { return state; },
            get phy() { return phy; },
            get RIG() { return typeof RIG !== 'undefined' ? RIG : null; },
            get HOOK_MASTER_OFFSET_Y() { return typeof HOOK_MASTER_OFFSET_Y === 'number' ? HOOK_MASTER_OFFSET_Y : -0.56; },
            get spreaderRootGroup() { return typeof spreaderRootGroup !== 'undefined' ? spreaderRootGroup : null; },
            get clampBeamAboveCargoRoof() { return clampBeamAboveCargoRoof; },
            get alignBasketBars() { return alignBasketBars; },
            get isStsDirectAttach() { return typeof isStsDirectAttach === 'function' ? isStsDirectAttach : null; },
            get seatStsSpreaderToCargo() { return typeof seatStsSpreaderToCargo === 'function' ? seatStsSpreaderToCargo : null; },
            get supportY() { return typeof supportY === 'function' ? supportY : null; },
            get kinematicRigPose() { return kinematicRigPose; },
            get cargoCeilingUnderBeam() { return cargoCeilingUnderBeam; },
            get depenetrateBeamFromCargo() { return depenetrateBeamFromCargo; },
            get settleBeamsToUpperBridle() { return settleBeamsToUpperBridle; },
            get dualHookOffsetX() { return dualHookOffsetX; },
            get memberSpec() { return memberSpec; },
            get cascadedTopOffsetY() { return typeof cascadedTopOffsetY === 'function' ? cascadedTopOffsetY : null; },
            get memberCatalog() { return memberCatalog; },
            get memberStore() { return memberStore; },
            get addPickMark() { return addPickMark; },
            get endOf() { return endOf; },
            get getRigSpec() { return getRigSpec; },
            get hasExplicitCableLength() { return hasExplicitCableLength; },
            get updateStsHeadblockVisual() { return typeof updateStsHeadblockVisual === 'function' ? updateStsHeadblockVisual : null; },
            get STS_TWISTLOCK_FOOT_Y() { return typeof STS_TWISTLOCK_FOOT_Y === 'number' ? STS_TWISTLOCK_FOOT_Y : -0.34; },
            get STS_TWISTLOCK_TIP_BELOW() { return typeof STS_TWISTLOCK_TIP_BELOW === 'number' ? STS_TWISTLOCK_TIP_BELOW : 0.08; },
            get stsSpreaderSizeIndependent() { return typeof stsSpreaderSizeIndependent === 'function' ? stsSpreaderSizeIndependent : null; },
            get resolveStsFitToCargo() { return typeof resolveStsFitToCargo === 'function' ? resolveStsFitToCargo : null; },
            get rebuildSpreaderVisuals() { return typeof rebuildSpreaderVisuals === 'function' ? rebuildSpreaderVisuals : null; },
            get setSymmetricLugsFromDimensions() { return typeof setSymmetricLugsFromDimensions === 'function' ? setSymmetricLugsFromDimensions : null; },
            get stsLockedYawRad() { return typeof stsLockedYawRad === 'function' ? stsLockedYawRad : null; },
            get softLockYawQuat() { return softLockYawQuat; },
            get cargoShellTopRaw() { return cargoShellTopRaw; },
            get getLPBoundingSpan() { return typeof getLPBoundingSpan === 'function' ? getLPBoundingSpan : null; },
            get spanBase() { return spanBase; },
            get customBeamMeshes() { return typeof customBeamMeshes !== 'undefined' ? customBeamMeshes : null; },
            get lowerPlanOffset() { return lowerPlanOffset; },
            get cableIsBroken() { return cableIsBroken; },
            get nominalSpreaderYawDeg() { return nominalSpreaderYawDeg; },
            get isoCornerHoleHalf() { return typeof isoCornerHoleHalf === 'function' ? isoCornerHoleHalf : null; },
            get activeCargoVisual() { return typeof activeCargoVisual !== 'undefined' ? activeCargoVisual : null; },
            get cogIndicatorGroup() { return typeof cogIndicatorGroup !== 'undefined' ? cogIndicatorGroup : null; },
            get clearTwinFallenHalves() { return clearTwinFallenHalves; },
            get G_EARTH() { return G_EARTH; },
            get scene() { return typeof scene !== 'undefined' ? scene : null; },
            get ensureCableBreakState() { return typeof ensureCableBreakState === 'function' ? ensureCableBreakState : null; },
            get syncPoseLockUI() { return typeof syncPoseLockUI === 'function' ? syncPoseLockUI : null; },
            get isHoistRising() { return typeof isHoistRising === 'function' ? isHoistRising : null; },
            get isHoistLowering() { return typeof isHoistLowering === 'function' ? isHoistLowering : null; },
            get cargoHoistRates() { return typeof cargoHoistRates === 'function' ? cargoHoistRates : null; },
            get L() { return typeof L === 'function' ? L : null; },
            get GFX() { return typeof GFX !== 'undefined' ? GFX : null; },
            get hoistHookInvMass() { return hoistHookInvMass; },
            get hoistHookInvMassPos() { return hoistHookInvMassPos; },
            get hoistPushHook() { return hoistPushHook; },
            get hoistKickHook() { return hoistKickHook; },
            get cableInvMass() { return cableInvMass; },
            get alphaFromTorque() { return alphaFromTorque; },
            get beamOuterDiameter() { return beamOuterDiameter; },
            get memberDiameter() { return memberDiameter; },
            get dunnageGroup() { return typeof dunnageGroup !== 'undefined' ? dunnageGroup : null; },
            get beamCargoContactPad() { return beamCargoContactPad; },
            get pushOutOfCargoShellWorld() { return pushOutOfCargoShellWorld; },
            get clampHookOutOfSolids() { return clampHookOutOfSolids; }
        };

        function seedBeamsFromKinematic() { return GFX.BeamPhysicsModules.seedBeamsFromKinematic(_beamsDeps); }
        function attachWorld(end) { return GFX.BeamPhysicsModules.attachWorld(end, _beamsDeps); }
        function preserveOtherCables() { return GFX.BeamPhysicsModules.preserveOtherCables(_beamsDeps); }
        function pickSpreaderPos(memberId, off) { return GFX.BeamPhysicsModules.pickSpreaderPos(memberId, off, _beamsDeps); }
        function placeExtraPicks() { return GFX.BeamPhysicsModules.placeExtraPicks(_beamsDeps); }
        function appendUserCables(plan) { return GFX.BeamPhysicsModules.appendUserCables(plan, _beamsDeps); }
        function holdCableLengths() { return GFX.BeamPhysicsModules.holdCableLengths(_beamsDeps); }
        function syncCableRest(captureDesign) { return GFX.BeamPhysicsModules.syncCableRest(captureDesign, _beamsDeps); }
        function applyBeamVisuals() { return GFX.BeamPhysicsModules.applyBeamVisuals(_beamsDeps); }

        function seatStsSpreaderToCargo() { return GFX.BeamPhysicsModules.seatStsSpreaderToCargo(_beamsDeps); }
        if (typeof window !== 'undefined') window.seatStsSpreaderToCargo = seatStsSpreaderToCargo;
        function syncHookToRigTaut() { return GFX.BeamPhysicsModules.syncHookToRigTaut(_beamsDeps); }
        window.syncHookToRigTaut = syncHookToRigTaut;
        function activeCogLocal() { return GFX.BeamPhysicsModules.activeCogLocal(_beamsDeps); }
        function cargoComNow() { return GFX.BeamPhysicsModules.cargoComNow(_beamsDeps); }
        function writeCargoCom(com) { return GFX.BeamPhysicsModules.writeCargoCom(com, _beamsDeps); }
        function spinQuat(q, dth, maxAng) { return GFX.BeamPhysicsModules.spinQuat(THREE, q, dth, maxAng); }
        function cableIsBroken(c) { return GFX.BeamPhysicsModules.cableIsBroken(c, state); }
        function cargoHasIntactLoadLegs() { return GFX.BeamPhysicsModules.cargoHasIntactLoadLegs(_beamsDeps); }
        function cargoAabbClearance() { return GFX.BeamPhysicsModules.cargoAabbClearance(_beamsDeps); }
        function lowerLegIsUnloadedByTopFailure(c) { return GFX.BeamPhysicsModules.lowerLegIsUnloadedByTopFailure(c, state); }
        function basketUsesKinematicPose() { return GFX.BeamPhysicsModules.basketUsesKinematicPose(_beamsDeps); }
        function beamIsSuspended(b) { return GFX.BeamPhysicsModules.beamIsSuspended(b, _beamsDeps); }

        function stsLockedYawRad() { return GFX.BeamPhysicsModules.stsLockedYawRad(_beamsDeps); }
        function softLockYawQuat(q, wantYaw, maxLean, blend) { return GFX.BeamPhysicsModules.softLockYawQuat(THREE, q, wantYaw, maxLean, blend); }
        function constrainStsSpreaderYaw(dt) { return GFX.BeamPhysicsModules.constrainStsSpreaderYaw(dt, _beamsDeps); }
        function stsTwinCableMode() { return GFX.BeamPhysicsModules.stsTwinCableMode(); }
        function twinTwentyLayout() { return GFX.BeamPhysicsModules.twinTwentyLayout(_beamsDeps); }
        function ensureTwinCableFlareState() { return GFX.BeamPhysicsModules.ensureTwinCableFlareState(phy); }
        function twinHalfLocalCog(layout) { return GFX.BeamPhysicsModules.twinHalfLocalCog(layout, _beamsDeps); }
        function twinOuterToCogLever(layout) { return GFX.BeamPhysicsModules.twinOuterToCogLever(layout, _beamsDeps); }
        function twinCableFlareTargetPitch(clearanceM) { return GFX.BeamPhysicsModules.twinCableFlareTargetPitch(clearanceM, _beamsDeps); }
        function makeTwinCogMarker(name, color) { return GFX.BeamPhysicsModules.makeTwinCogMarker(THREE, name, color); }
        function ensureTwinCogMarkers() { return GFX.BeamPhysicsModules.ensureTwinCogMarkers(_beamsDeps); }
        function clearTwinCogMarkers() { return GFX.BeamPhysicsModules.clearTwinCogMarkers(_beamsDeps); }
        function twinCableInnerBottomOutward(pitchRad, layout) { return GFX.BeamPhysicsModules.twinCableInnerBottomOutward(pitchRad, layout); }
        function twinCableGeometricSep(pitchRad, layout) { return GFX.BeamPhysicsModules.twinCableGeometricSep(pitchRad, layout, _beamsDeps); }
        function twinCableFrictionParams(peakPitchRad, weightT) { return GFX.BeamPhysicsModules.twinCableFrictionParams(THREE, peakPitchRad, weightT); }
        function twinHalfPose(side, pitchAbs, sepExtra, layout) { return GFX.BeamPhysicsModules.twinHalfPose(side, pitchAbs, sepExtra, layout, _beamsDeps); }
        function twinHalfMatrix(side, pitchAbs, sepExtra, layout) { return GFX.BeamPhysicsModules.twinHalfMatrix(side, pitchAbs, sepExtra, layout, _beamsDeps); }
        function placeTwinHalfAboutOuterPivot(box, restX, pivotX, pitchRad, lugY) { return GFX.BeamPhysicsModules.placeTwinHalfAboutOuterPivot(box, restX, pivotX, pitchRad, lugY); }
        function resetStsTwinCableFlareVisual() { return GFX.BeamPhysicsModules.resetStsTwinCableFlareVisual(_beamsDeps); }
        function clearStsTwinCableFlareState() { return GFX.BeamPhysicsModules.clearStsTwinCableFlareState(_beamsDeps); }

        function twinHalfLegIndices(side) { return GFX.BeamPhysicsModules.twinHalfLegIndices(side); }
        function twinHalfFullyCut(side) { return GFX.BeamPhysicsModules.twinHalfFullyCut(side, _beamsDeps); }
        function clearTwinFallenHalves() { return GFX.BeamPhysicsModules.clearTwinFallenHalves(_beamsDeps); }
        function detachTwinHalfIfCut(side) { return GFX.BeamPhysicsModules.detachTwinHalfIfCut(side, _beamsDeps); }
        function checkTwinHalfDetachment() { return GFX.BeamPhysicsModules.checkTwinHalfDetachment(_beamsDeps); }
        function stepTwinFallenHalves(frameDt) { return GFX.BeamPhysicsModules.stepTwinFallenHalves(frameDt, _beamsDeps); }
        function applyStsTwinCableFlareVisual() { return GFX.BeamPhysicsModules.applyStsTwinCableFlareVisual(_beamsDeps); }
        function syncTwinCableLugsFromFlare() { return GFX.BeamPhysicsModules.syncTwinCableLugsFromFlare(_beamsDeps); }
        function twinCableContactLocals() { return GFX.BeamPhysicsModules.twinCableContactLocals(_beamsDeps); }
        function twinInnerBottomLocals(pitchAbs, sepExtra, layout) { return GFX.BeamPhysicsModules.twinInnerBottomLocals(pitchAbs, sepExtra, layout, _beamsDeps); }
        function twinInnerBottomWorldMinY(pitchAbs, sepExtra, layout) { return GFX.BeamPhysicsModules.twinInnerBottomWorldMinY(pitchAbs, sepExtra, layout, _beamsDeps); }
        function twinPitchToPlantInner(sepExtra, layout) { return GFX.BeamPhysicsModules.twinPitchToPlantInner(sepExtra, layout, _beamsDeps); }
        function stsLegsGeometricallyTaut(eps) { return GFX.BeamPhysicsModules.stsLegsGeometricallyTaut(eps, _beamsDeps); }
        function clampTwinInnerToesPenetration(pitchAbs, sepExtra, layout) { return GFX.BeamPhysicsModules.clampTwinInnerToesPenetration(pitchAbs, sepExtra, layout, _beamsDeps); }

        function stepStsTwinCableFlare(frameDt) { return GFX.BeamPhysicsModules.stepStsTwinCableFlare(frameDt, _beamsDeps); }
        function enforceStsSpreaderAsHeadblock(frameDt) { return GFX.BeamPhysicsModules.enforceStsSpreaderAsHeadblock(frameDt, _beamsDeps); }
        function enforceStsDirectTwistlockCouple(frameDt) { return GFX.BeamPhysicsModules.enforceStsDirectTwistlockCouple(frameDt, _beamsDeps); }
        if (typeof window !== 'undefined') {
            Object.assign(window, {
                ensureTwinCogMarkers, twinHalfLocalCog, twinOuterToCogLever,
                stsTwinCableMode, stsLegsGeometricallyTaut, cargoHasIntactLoadLegs,
                cargoAabbClearance, detachTwinHalfIfCut, checkTwinHalfDetachment,
                stepTwinFallenHalves, twinCableFlareTargetPitch, twinCableInnerBottomOutward,
                twinCableGeometricSep, twinCableFrictionParams, twinHalfPose, twinHalfMatrix,
                placeTwinHalfAboutOuterPivot, applyStsTwinCableFlareVisual, syncTwinCableLugsFromFlare,
                twinCableContactLocals, twinInnerBottomLocals, twinInnerBottomWorldMinY,
                twinPitchToPlantInner, clampTwinInnerToesPenetration, stepStsTwinCableFlare,
                clearStsTwinCableFlareState, twinTwentyLayout
            });
        }

        function endCompliance(end, n, invMass, invI) { return GFX.BeamPhysicsModules.endCompliance(end, n, invMass, invI, _beamsDeps); }
        function endCompliancePos(end, n, invMass, invI) { return GFX.BeamPhysicsModules.endCompliancePos(end, n, invMass, invI, _beamsDeps); }
        function pushEnd(end, n, dl, invMass, invI) { return GFX.BeamPhysicsModules.pushEnd(end, n, dl, invMass, invI, _beamsDeps); }
        function kickEnd(end, n, j, invMass, invI, vCom, omega) { return GFX.BeamPhysicsModules.kickEnd(end, n, j, invMass, invI, vCom, omega, _beamsDeps); }
        function endVelocity(end, vCom, omega) { return GFX.BeamPhysicsModules.endVelocity(end, vCom, omega, _beamsDeps); }
        function solidRadius(members) { return GFX.BeamPhysicsModules.solidRadius(members, _beamsDeps); }
        function beamCollisionRadius(b) { return GFX.BeamPhysicsModules.beamCollisionRadius(b); }
        function calibrateBeamCollisionProxy(b) { return GFX.BeamPhysicsModules.calibrateBeamCollisionProxy(b, _beamsDeps); }
        function beamAxis(b) { return GFX.BeamPhysicsModules.beamAxis(THREE, b); }
        function segmentEnds(b) { return GFX.BeamPhysicsModules.segmentEnds(THREE, b); }
        function beamSegments(b) { return GFX.BeamPhysicsModules.beamSegments(b, _beamsDeps); }
        function closestOnSegments(p1, q1, p2, q2) { return GFX.BeamPhysicsModules.closestOnSegments(THREE, p1, q1, p2, q2); }
        function craneSolids() { return GFX.BeamPhysicsModules.craneSolids(state); }
        function boxExit(local, hx, hy, hz) { return GFX.BeamPhysicsModules.boxExit(THREE, local, hx, hy, hz); }
        function stopClosing(v, w, origin, point, nrm, invM, invI, quat) { return GFX.BeamPhysicsModules.stopClosing(v, w, origin, point, nrm, invM, invI, quat, _beamsDeps); }
        function shoveBody(body, point, nrm, depth, v, w, maxStep) { return GFX.BeamPhysicsModules.shoveBody(body, point, nrm, depth, v, w, maxStep, _beamsDeps); }
        function beamContactSamples(b, nSegments) { return GFX.BeamPhysicsModules.beamContactSamples(b, nSegments, _beamsDeps); }
        function depenetrateBeamFromCargo(b, maxPasses) { return GFX.BeamPhysicsModules.depenetrateBeamFromCargo(b, maxPasses, _beamsDeps); }
        function keepSolidsApart(invMass, invI, vCom, omega) { return GFX.BeamPhysicsModules.keepSolidsApart(invMass, invI, vCom, omega, _beamsDeps); }
        function contactLocals() { return GFX.BeamPhysicsModules.contactLocals(_beamsDeps); }
        function balanceBeamBridles() { return GFX.BeamPhysicsModules.balanceBeamBridles(); }

        function runXpbdFrame(frameDt) {
            phy.rigLive = true;
            if ((phy.shockFrames || 0) > 0) phy.shockFrames -= 1;
            // Adaptive substeps: quiet / editing → fewer; lively swing → full accuracy
            const speedHint = (phy.cargoVel ? phy.cargoVel.length() : 0)
                + (phy.hookVel ? phy.hookVel.length() * 0.5 : 0)
                + ((phy.beams || []).reduce((s, b) => s + (b.v ? b.v.length() : 0), 0) * 0.25);
            const perfLow = !!(state.renderPerf && state.renderPerf.level < 1);
            let substeps = 20;
            if (perfLow) substeps = 10;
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
            const mu = state.groundId === 'soil' ? 0.62 : (state.groundId === 'rough' ? 0.48 : 0.5);
            (phy.cables || []).forEach(c => { c._sum = 0; c._n = 0; });
            let clearance = Infinity;

            // Rest lengths change with gear edits, not every XPBD substep
            syncCableRest(false);

            // Site wind: mean + shear + stochastic turbulence, advanced once per frame
            stepWindField(frameDt);

            const rCog0 = new THREE.Vector3(slideCogX, cogY, slideCogZ).applyQuaternion(phy.cargoQuat);
            const vCom = phy.cargoVel.clone().add(new THREE.Vector3().crossVectors(phy.cargoOmega, rCog0));
            const omega = phy.cargoOmega.clone();

            const stsDirectControlled = state.beamType === 'container_spreader'
                && typeof isStsDirectAttach === 'function'
                && isStsDirectAttach()
                && cargoHasIntactLoadLegs();

            for (let step = 0; step < substeps; step++) {
                if (stsDirectControlled && phy.hoist) {
                    // Prevent elastic hoist spring from oscillating on unloaded STS Direct cables during Hạ / Hạ đất.
                    phy.hoist.vel.y = 0;
                    phy.hoist.off.y = THREE.MathUtils.lerp(phy.hoist.off.y, 0, 0.45);
                    phy.hoist.offLP.y = THREE.MathUtils.lerp(phy.hoist.offLP.y, 0, 0.45);
                }
                advanceHook(dt);

                const rCog = new THREE.Vector3(slideCogX, cogY, slideCogZ).applyQuaternion(phy.cargoQuat);
                const com = phy.cargoPos.clone().add(rCog);
                if (stsDirectControlled && !state.poseLock) {
                    // STS Direct is driven smoothly by the headblock & twistlock coupler after XPBD.
                    // Skipping free-fall gravity integration avoids cargo dropping below the spreader every substep
                    // only to be snapped back upward at end-of-frame (giật cục khi Hạ).
                    vCom.set(0, 0, 0);
                    omega.set(0, 0, 0);
                } else {
                    vCom.y -= G_EARTH * dt;
                    // Aerodynamics: relative-wind drag per exposed face, pressure-centre
                    // torque on an eccentric CoG, and quadratic rotational air damping.
                    applyCargoAerodynamics(dt, vCom, omega, invMass, invI, rCog);
                    // Euler gyroscopic coupling  I·ω̇ = −ω × (I·ω)  (implicit, stable)
                    applyGyroscopicTerm(omega, phy.cargoQuat, invI, dt);
                    const wLen = omega.length();
                    if (wLen > 1e-7) phy.cargoQuat.premultiply(new THREE.Quaternion().setFromAxisAngle(omega.clone().multiplyScalar(1 / wLen), wLen * dt)).normalize();
                    com.addScaledVector(vCom, dt);
                    writeCargoCom(com);
                }

                if (basketUsesKinematicPose()) {
                    alignBasketBars();
                } else if (stsDirectControlled) {
                    // STS Direct headblock & twistlocks track trolley deterministically at unified hoist rate
                    (phy.beams || []).forEach(b => { b.v.y = 0; });
                } else {
                    (phy.beams || []).forEach(b => {
                        b.v.y -= G_EARTH * dt;
                        const bs = b.v.length();
                        if (bs > 0.05) b.v.addScaledVector(b.v, -Math.min(0.4, 0.08 * bs) * dt);
                        applyBeamAerodynamics(dt, b);
                        applyGyroscopicTerm(b.w, b.q, b.invI, dt);
                        // Locked hook / STS spreader: torsional restore — no free swivel like a hook block
                        const lockYaw = state.hookSwivelEnabled === false
                            || state.beamType === 'container_spreader';
                        if (lockYaw) {
                            const eul = new THREE.Euler().setFromQuaternion(b.q, 'YXZ');
                            const wantYaw = state.beamType === 'container_spreader'
                                ? stsLockedYawRad()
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
                    // Take-up invariant: a floating beam cannot leave upper bridles slack
                    settleBeamsToUpperBridle();
                }

                const axialImpulseCap = (end, dir) => {
                    if (!end || end.kind === 'hook') return 1e8;
                    let mass, quat, tensor, origin;
                    if (end.kind === 'cargo') {
                        mass = 1 / Math.max(1e-8, invMass);
                        quat = phy.cargoQuat;
                        tensor = invI;
                        origin = cargoComNow();
                    } else if (end.body) {
                        mass = end.body.mass;
                        quat = end.body.q;
                        tensor = end.body.invI;
                        origin = end.body.x;
                    } else return 1e8;
                    const axis = dir ? dir.clone() : new THREE.Vector3(0, 1, 0);
                    const rxn = new THREE.Vector3().crossVectors(attachWorld(end).sub(origin), axis);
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
                        // A lower sling remains a real, inextensible connection
                        // after its neighbouring upper bridle parts.  Disabling it
                        // created a phantom gap: its pins could separate by 10 m
                        // while the UI still stated a 2 m sling.  Only a cable that
                        // actually broke may lose its A↔B constraint.
                        if (cableIsBroken(c) || lowerLegIsUnloadedByTopFailure(c)
                            || !c.a || !c.b || (c.a.kind === 'body' && !c.a.body) || (c.b.kind === 'body' && !c.b.body)) {
                            c.slack = true;
                            c._j = 0;
                            return;
                        }
                        if (state.beamType === 'container_spreader' && typeof isStsDirectAttach === 'function' && isStsDirectAttach() && cargoHasIntactLoadLegs()) {
                            c.slack = false;
                            c._j = 0;
                            return;
                        }
                        const pA = attachWorld(c.a);
                        const pB = attachWorld(c.b);
                        const delta = pB.clone().sub(pA);
                        const dist = delta.length();
                        if (!(dist > 1e-4)) return;
                        const n = delta.multiplyScalar(1 / dist);
                        c.n = n.clone().negate();
                        if (basketUsesKinematicPose() && c.role === 'upper') {
                            const bar = c.b && c.b.body;
                            c.slack = dist < (c.L0 - 0.025) || !!(bar && bar.isRestingOnCargo);
                            return;
                        }
                        const slackThresh = c.slack ? (c.L0 - 0.001) : (c.L0 - 0.004);
                        if (dist < slackThresh) {
                            c.slack = true;
                            return;
                        }
                        const sep = n.dot(endVelocity(c.b, vCom, omega)) - n.dot(endVelocity(c.a, vCom, omega));
                        // Hard near-inextensible cap — large soft stretch looked like rubber bands.
                        // STS haul is progressive but capped soft so we don't overshoot → bounce.
                        const rawStretch = Math.max(0, dist - c.L0);
                        // Direct STS pins only: soft haul. Cable STS = same stretch cap as H-beam.
                        const stsDirectLeg = c.role === 'leg'
                            && state.beamType === 'container_spreader'
                            && typeof isStsDirectAttach === 'function'
                            && isStsDirectAttach()
                            && rawStretch > 0.05;
                        const stretch = Math.min(
                            rawStretch,
                            stsDirectLeg ? Math.min(0.028, 0.012 + rawStretch * 0.15) : 0.035
                        );
                        // Geometric overrun bookkeeping for the hoist model: a large
                        // overrun means the rig is being re-seated after a discontinuity
                        // (rebuild / teleport), not loaded physically.
                        if (rawStretch > (phy.solverMaxOverrun || 0)) phy.solverMaxOverrun = rawStretch;
                        // Pure Split-Impulse Inextensible Cable Solver:
                        // 1) Velocity impulse ONLY resolves relative separating velocity (zero velocity injection from stretch!)
                        const xpbdAlpha = (typeof RIG !== 'undefined' && RIG.computeXpbdCableCompliance)
                            ? RIG.computeXpbdCableCompliance(c, state, dt)
                            : 0;
                        const wSum = Math.max(1e-8, endCompliance(c.a, n, invMass, invI) + endCompliance(c.b, n.clone().negate(), invMass, invI) + xpbdAlpha);
                        let j = (sep * 0.96) / wSum;
                        const cap = Math.min(axialImpulseCap(c.a, n), axialImpulseCap(c.b, n.clone().negate()));
                        if (j > cap) j = cap;
                        if (c._j + j < 0) j = -c._j;
                        c._j += j;
                        // STS direct: twistlocks stay locked — always transmit lift into the cargo.
                        const stsDirectPin = c.role === 'leg'
                            && (typeof isStsDirectAttach === 'function')
                            && isStsDirectAttach();
                        const isLegUnderRestingBeam = !stsDirectPin
                            && c.role === 'leg' && c.a && c.a.body
                            && (c.a.body.isRestingOnCargo
                                || !beamIsSuspended(c.a.body)
                                || (state.beamType === 'basket' && basketUsesKinematicPose() && c.a.body._basketPathReady === false));
                        kickEnd(c.a, n, j, invMass, invI, vCom, omega);
                        if (!isLegUnderRestingBeam) {
                            kickEnd(c.b, n, -j, invMass, invI, vCom, omega);
                        }
                        // 2) Split position projection removes geometric drift without injecting upward bounce velocity
                        if (stretch > 1e-5) {
                            const hoistStopped = !phy.autoHoistActive && Math.abs(phy.hoistSpeed || 0) < 0.01 && (!phy.hookVel || phy.hookVel.y <= 0.01);
                            // Direct STS pins: soft projection. Cable STS = same as H-beam (harder corr).
                            const stsSoft = !!stsDirectLeg;
                            const corr = stretch * (hoistStopped
                                ? 0.28
                                : (stsSoft ? 0.32 : (rawStretch > 0.35 ? 0.35 : 0.92)));
                            if (isLegUnderRestingBeam) {
                                const dl = corr / Math.max(1e-8, endCompliancePos(c.a, n, invMass, invI));
                                pushEnd(c.a, n, dl, invMass, invI);
                            } else {
                                const wPos = Math.max(1e-8, endCompliancePos(c.a, n, invMass, invI) + endCompliancePos(c.b, n.clone().negate(), invMass, invI) + xpbdAlpha);
                                const dl = corr / wPos;
                                pushEnd(c.a, n, dl, invMass, invI);
                                pushEnd(c.b, n, -dl, invMass, invI);
                            }
                        }
                        // Coincident rest length alone is not tension.  A cable is
                        // taut only after it has actually transmitted an impulse
                        // (or has a measurable geometric overrun).  Otherwise the
                        // renderer must be free to show its gravity sag instead of
                        // drawing a fake straight, unsupported line.
                        // Legs under a beam still parked on the cargo carry no lift
                        // load — keep them slack even if pins happen to sit ~L0 apart.
                        if (isLegUnderRestingBeam && c._j <= 1e-5 && stretch < 0.008) {
                            c.slack = true;
                            c._j = 0;
                        } else {
                            c.slack = c._j <= 1e-6 && dist < (c.L0 - 0.001);
                        }
                    });
                }
                if (basketUsesKinematicPose()) {
                    alignBasketBars();
                }

                const contacts = contactLocals();
                let minGap = Infinity;
                for (let pass = 0; pass < 2; pass++) {
                    for (let s = 0; s < contacts.length; s++) {
                        const comN = cargoComNow();
                        const wpt = contacts[s].clone().applyQuaternion(phy.cargoQuat).add(phy.cargoPos);
                        const gap = wpt.y - supportY(wpt.x, wpt.z);
                        if (gap < minGap) minGap = gap;
                        if (gap >= -1e-5) continue;
                        const nrm = (typeof supportNormal === 'function')
                            ? supportNormal(wpt.x, wpt.z)
                            : new THREE.Vector3(0, 1, 0);
                        const r = wpt.clone().sub(comN);
                        const w = Math.max(1e-8, cableInvMass(r, nrm, phy.cargoQuat, invI, invMass));
                        // gap is vertical against the height field, so convert it
                        // to normal penetration before projecting the contact.
                        const penetration = Math.min(-gap / Math.max(0.15, nrm.y), 0.2);
                        const lam = penetration / w;
                        comN.addScaledVector(nrm, lam * invMass);
                        spinQuat(phy.cargoQuat, alphaFromTorque(new THREE.Vector3().crossVectors(r, nrm.clone().multiplyScalar(lam)), phy.cargoQuat, invI));
                        writeCargoCom(comN);
                        const vpt = vCom.clone().add(new THREE.Vector3().crossVectors(omega, r));
                        const vn = vpt.dot(nrm);
                        if (vn < -3.2) phy.pendingImpact = Math.max(phy.pendingImpact || 0, -vn);
                        else if (vn < -0.22 && (phy.touchdownCooldown || 0) <= 0) {
                            phy.touchdownCooldown = 18;
                            if (typeof simAudio !== 'undefined') {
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
                clearance = Math.min(clearance, minGap);

                keepSolidsApart(invMass, invI, vCom, omega);

                let anyTautLeg = false;
                const grossLoadStepLimitT = ((phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : state.weight) + (phy.gearWeight || 1.0)) * 3.0;
                (phy.cables || []).forEach(c => {
                    let stepT = (c._j > 1e-6 && !cableIsBroken(c)) ? (c._j / dt) / (1000 * G_EARTH) : 0;
                    if (stepT > grossLoadStepLimitT) stepT = grossLoadStepLimitT;
                    c._sum += stepT;
                    c._n += 1;
                    if (!c.slack && c.role === 'leg') anyTautLeg = true;
                });
                // Broken stubs: free tips fall under gravity; attachments only feel stub self-weight
                integrateBrokenCableStubs(dt, invMass, invI, vCom, omega);
                // Heavy steel inertia & non-bouncing hoist arrest:
                // Prevent runaway numerical explosion while leaving full freedom for smooth angular tilt and pendulum swinging
                const hoistStopped = !phy.autoHoistActive && Math.abs(phy.hoistSpeed || 0) < 0.01 && (!phy.hookVel || phy.hookVel.y <= 0.01);
                if (anyTautLeg || hoistStopped) {
                    const maxUpward = (phy.hookVel && phy.hookVel.y > 0.01)
                        ? (phy.hookVel.y + 0.35)
                        : 0.015;
                    if (vCom.y > maxUpward) vCom.y = maxUpward;
                }
                if (minGap < 0.35 && vCom.y > 0.8) vCom.y = Math.min(vCom.y, Math.max(0.2, phy.hookVel.y + 0.2));
                // Lowering near deck: never allow an upward bounce (Hạ → nảy / giật)
                const lowering = (phy.hoistSpeed || 0) < -0.01
                    || (phy.hookTarget && phy.hookTarget.y < phy.hookPos.y - 0.02)
                    || (phy.hookVel && phy.hookVel.y < -0.02);
                if (lowering && minGap < 0.35 && vCom.y > 0) vCom.y = 0;
                if (lowering && minGap < 0.20) {
                    omega.multiplyScalar(Math.exp(-dt * 8));
                    vCom.x *= Math.exp(-dt * 4);
                    vCom.z *= Math.exp(-dt * 4);
                }

                // Arrest against the quay only when the fused body is actually down.
                // Twin flare toes kissing the ground after a cable cut must NOT freeze
                // a mid-air COM (looked like “cắt cáp mà đứng yên giữa trời”).
                const aabbClear = cargoAabbClearance();
                const trulySeated = aabbClear < 0.06;
                const freeFallCut = !cargoHasIntactLoadLegs() && aabbClear > 0.10;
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
                    // Phase 3: gravitational restoring torque τ = r_CoG × mg
                    // Only when nearly settled (no hoist) — avoid kicking grounded cargo airborne.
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
                    // Anti-float: detached load path never climbs mid-air
                    vCom.y = 0;
                }
                // Stable industrial damping. Slightly softer when airborne so askew
                // lifts can sway, but never soft enough to explode after take-up.
                const airborne = minGap > 0.08;
                const gearT = Math.max(0.2, phy.gearWeight || 1.0);
                const gearStubborn = THREE.MathUtils.clamp(Math.sqrt(gearT / 1.2), 0.75, 1.8);
                let upperLen = 2.5;
                const uppers = (phy.cables || []).filter(c => c.role === 'upper' && !cableIsBroken(c));
                if (uppers.length) {
                    upperLen = uppers.reduce((s, c) => s + (c.L0 || 2.5), 0) / uppers.length;
                }
                const lenSwing = THREE.MathUtils.clamp(Math.sqrt(Math.max(0.8, upperLen) / 2.5), 0.85, 1.25);
                const cargoDamp = airborne ? Math.max(2.18, 2.28 / lenSwing) : 1.35;
                const planDamp = airborne ? (0.55 / lenSwing) : 0.75;
                omega.multiplyScalar(Math.exp(-dt * cargoDamp));
                vCom.x *= Math.exp(-dt * planDamp);
                vCom.z *= Math.exp(-dt * planDamp);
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
                const r2 = activeCogLocal().applyQuaternion(phy.cargoQuat);
                phy.cargoOmega.copy(omega);
                phy.cargoVel.copy(vCom).sub(new THREE.Vector3().crossVectors(omega, r2));
            }

            (phy.cables || []).forEach(c => { c.tensionT = c._n ? c._sum / c._n : 0; });
            // STS direct: soft couple once after XPBD (hard double-snap was the hoist jerk)
            const stsDirectNow = (typeof isStsDirectAttach === 'function') && isStsDirectAttach();
            if (state.beamType === 'container_spreader') enforceStsSpreaderAsHeadblock(frameDt);
            if (stsDirectNow) {
                enforceStsDirectTwistlockCouple(frameDt);
                if (typeof RIG !== 'undefined' && RIG.populateStsDirectTensions) {
                    const clrNow = (phy.groundClearance || 0) > 0.015 || (typeof isHoistRising === 'function' && isHoistRising());
                    RIG.populateStsDirectTensions(phy.cables, state.weight || 0, phy.gearWeight || 9.5, clrNow);
                }
            }
            if (state.beamType === 'lifting_beam' && typeof RIG !== 'undefined' && RIG.solveHBeamDirectCoupling) {
                const topM = state.liftingBeamTopMode || 'bridle2';
                const botM = state.liftingBeamBottomMode || 'cable';
                const b0 = (phy.beams || [])[0];
                if (b0 && (topM === 'direct_hook' || botM === 'direct')) {
                    const gY = (typeof supportY === 'function') ? supportY(b0.x.x, b0.x.z) : 0;
                    const upOk = !(phy.cables || []).some(c => c.role === 'upper' && cableIsBroken(c));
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
                    if (botM === 'direct' && !state.poseLock && (beamIsSuspended(b0) || (phy.groundClearance || 0) > 0.05 || sol.clearance > 0.02)) {
                        phy.cargoPos.x = b0.x.x; phy.cargoPos.z = b0.x.z; phy.cargoPos.y = sol.cargoY;
                        phy.cargoQuat.slerp(sol.quat, 0.25); b0.q.slerp(sol.quat, 0.25);
                        phy.groundClearance = sol.clearance; b0.isRestingOnCargo = sol.seatedOnDeck;
                    }
                }
            }
            constrainStsSpreaderYaw(frameDt);
            // Airborne: kill false slack flicker on load-bearing legs (chains looked hung)
            if ((phy.groundClearance || 0) > 0.08) {
                (phy.cables || []).forEach(c => {
                    if (c.role !== 'leg' || cableIsBroken(c) || lowerLegIsUnloadedByTopFailure(c)) return;
                    const span = attachWorld(c.a).distanceTo(attachWorld(c.b));
                    if (span >= (c.L0 || 1) - 0.04 || (c.tensionT || 0) > 0.05) {
                        c.slack = false;
                        if ((c.tensionT || 0) < 0.08) c.tensionT = Math.max(c.tensionT || 0, 0.12);
                    }
                });
            }
            // Skip depenetration while STS is lifting / flared — beam↔cargo shoves
            // fight outer cable picks and make the twin “nẩy tưng tưng”.
            const stsBusy = state.beamType === 'container_spreader'
                && (
                    stsDirectNow
                    || (phy.hoistSpeed || 0) > 0.01
                    || (phy.hoistSpeed || 0) < -0.01
                    || !!phy.autoHoistActive
                    || (phy.groundClearance || 0) > 0.04
                    || (phy.twinCableFlare && (
                        phy.twinCableFlare.active
                        || (phy.twinCableFlare.pitchA || 0) > 0.02
                        || (phy.twinCableFlare.pitchB || 0) > 0.02
                    ))
                );
            const lbDirectBusy = state.beamType === 'lifting_beam' && (state.liftingBeamBottomMode || 'cable') === 'direct' && (phy.groundClearance || 0) > 0.02;
            if (!stsBusy && !lbDirectBusy && (state.beamType !== 'basket' || (phy.groundClearance || 0) <= 0.05)) {
                (phy.beams || []).forEach(b => depenetrateBeamFromCargo(b, state.beamType === 'basket' ? 6 : 10));
            }
            if (basketUsesKinematicPose()) {
                alignBasketBars();
                if ((phy.groundClearance || 0) <= 0.05) {
                    (phy.beams || []).forEach(b => depenetrateBeamFromCargo(b, 2));
                }
                (phy.cables || []).forEach(c => {
                    const pA = attachWorld(c.a);
                    const pB = attachWorld(c.b);
                    const dir = pA.clone().sub(pB);
                    if (dir.lengthSq() > 1e-6) c.n = dir.normalize();
                });
                const barShareT = ((phy.massBreakdown ? phy.massBreakdown.beamMassT : 0.25) || 0.25) * 0.25;
                (phy.cables || []).forEach(cUp => {
                    if (cUp.role !== 'upper') return;
                    const cLeg = (phy.cables || []).find(cl => cl.role === 'leg' && cl.index === cUp.index);
                    if (!cLeg || cableIsBroken(cUp) || cableIsBroken(cLeg)) {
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
            const beamAxis = topBeam
                ? new THREE.Vector3(topBeam.axis === 'z' ? 0 : 1, 0, topBeam.axis === 'z' ? 1 : 0).applyQuaternion(topBeam.q).normalize()
                : null;
            (phy.cables || []).forEach(c => {
                if (c.role !== 'upper' || !(c.tensionT > 0.05) || !c.n) return;
                const axialProj = beamAxis ? Math.abs(c.n.dot(beamAxis)) : Math.sqrt(Math.max(0, 1 - c.n.y * c.n.y));
                comp += c.tensionT * axialProj;
                compN += 1;
            });
            phy.beamCompression = compN ? comp / compN : 0;
            phy.groundClearance = isFinite(clearance) ? Math.max(0, clearance) : 0;

            // After cable XPBD: force Flat Rack off the OOG outer skin (cables must not leave it buried)
            if (phy.oogState && (phy.oogState.status === 'falling' || phy.oogState.status === 'grounded')) {
                resolveFlatRackFallenOogContacts(frameDt);
                resolveFlatRackFallenOogContacts(frameDt);
            }
            publishAeroTelemetry();
            publishHoistTelemetry();
            stepStructuralDeformation(frameDt);
            // Twin + cable: outer-only picks → unsupported junction pries open
            stepStsTwinCableFlare(frameDt);
            // Detached twin 20fts after cable cut fall under gravity
            if (typeof checkTwinHalfDetachment === 'function') checkTwinHalfDetachment();
            if (typeof stepTwinFallenHalves === 'function') stepTwinFallenHalves(frameDt);

            // === PHASE 1: Industrial rigging evaluate (topology / hitch / DNV / 3-zone) ===
            // Sits atop XPBD — does not alter runXpbdFrame integration order.
            const rigSolver = (typeof window !== 'undefined' && window.RIG && window.RIG.RiggingPhysicsSolver)
                ? window.RIG.RiggingPhysicsSolver
                : ((typeof RIG !== 'undefined' && RIG.RiggingPhysicsSolver) ? RIG.RiggingPhysicsSolver : null);
            if (rigSolver && state.rigSolver && state.rigSolver.enabled !== false) {
                try {
                    rigSolver.evaluate(phy, state, {
                        legSwl,
                        attachWorld,
                        cableIsBroken,
                        breakCable: (cable, frac) => {
                            // Zone 3 only: full snap path (impulse + free-fall + audio)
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
                } catch (e) {
                    // Non-fatal evaluation guard
                }
            }
            // === END PHASE 1 RIGGING EVALUATE ===
        }

        function stepStructuralDeformation(frameDt) {
            if (!phy.structuralDeformation) {
                phy.structuralDeformation = {
                    cargoDeflectionMm: 0,
                    cargoTwistDeg: 0,
                    beamDeflectionMm: 0,
                    beamTwistDeg: 0,
                    spreaderAmplification: 1.0,
                    eccentricTorqueNm: 0
                };
            }
            const StructClass = (typeof CAE !== 'undefined' && CAE.DeformableSteelStructure)
                || (typeof globalThis !== 'undefined' && globalThis.CAE && globalThis.CAE.DeformableSteelStructure)
                || (typeof window !== 'undefined' && window.CAE && window.CAE.DeformableSteelStructure);

            const visScale = (state && typeof state.visualExaggerationScale === 'number')
                ? state.visualExaggerationScale
                : 5.0;

            let targetCargoDeflectionMm = 0;
            let targetCargoTwistDeg = 0;
            let targetBeamDeflectionMm = 0;
            let targetBeamTwistDeg = 0;
            let targetSpreaderAmp = 1.0;
            let targetTorqueNm = 0;

            const airborne = !state.poseLock && (phy.groundClearance || 0) > 0.05;
            const cargoMassKg = Math.max(80, (phy.effectiveCargoWeightT != null ? phy.effectiveCargoWeightT : state.weight) * 1000);
            const totalCargoWeightN = cargoMassKg * 9.81;

            // 1. BEAM DEFORMATION
            if (phy.beams && phy.beams.length && state.beamType !== 'none') {
                const topBeam = phy.beams[0];
                const beamL = Math.max(1.0, topBeam.len || (state.beamLength || 6.0));
                const swlRef = Math.max(10, (state.gear?.beam?.swlT) || topBeam.swl || 30);
                const I_beam = Math.max(8.5e-4, beamL * beamL * swlRef * 4.5e-7); // m^4 (HEB / welded girder scaled with span & SWL)
                const J_beam = I_beam * 0.45; // m^4
                const P_compressionN = Math.max(0, (phy.beamCompression || 0) * 1000 * 9.81);

                // Vertical bending force on the beam (lower legs pulling down while upper bridle pulls up)
                let beamVerticalLoadN = 0;
                let beamLeftTensionN = 0;
                let beamRightTensionN = 0;
                (phy.cables || []).forEach(c => {
                    if (c.role === 'leg' && c.tensionT > 0.01 && !cableIsBroken(c)) {
                        const tN = c.tensionT * 1000 * 9.81;
                        beamVerticalLoadN += tN;
                        if (c.index % 2 === 0) beamLeftTensionN += tN;
                        else beamRightTensionN += tN;
                    }
                });

                if (airborne && beamVerticalLoadN < 100) {
                    beamVerticalLoadN = totalCargoWeightN;
                }

                const beamTorqueNm = Math.abs(beamLeftTensionN - beamRightTensionN) * (beamL * 0.25);

                if (StructClass) {
                    const beamStruct = new StructClass(beamL, I_beam, J_beam, 200, 79.3);
                    const beamState = beamStruct.computeDeformationState(beamVerticalLoadN, P_compressionN, beamTorqueNm);
                    targetBeamDeflectionMm = beamState.maxBendingDeflectionMm;
                    targetBeamTwistDeg = beamState.maxTorsionalTwistDeg;
                    targetSpreaderAmp = beamState.amplificationFactor;

                    // Phase 2+5: bind Euler-Bernoulli + Saint-Venant flex for all beam assemblies;
                    // apply subtle scale on CAD spreader fittings while keeping lifting beams full scale.
                    const isFrameCad = state.beamType === 'spreader' || state.beamType === 'container_spreader' || state.beamType === 'hbeam';
                    const canWarpBeam = state.beamType !== 'none' && state.beamType !== 'basket' && Boolean(topBeam.group);
                    if (topBeam.group && typeof beamStruct.applyMeshDeformation === 'function') {
                        if (canWarpBeam && airborne) {
                            beamStruct.applyMeshDeformation(
                                topBeam.group,
                                beamVerticalLoadN,
                                P_compressionN,
                                beamTorqueNm,
                                isFrameCad ? Math.min(1.0, visScale * 0.25) : Math.min(3.0, visScale),
                                topBeam.axis === 'z' ? 'z' : 'x'
                            );
                        } else {
                            beamStruct.applyMeshDeformation(
                                topBeam.group, 0, 0, 0, 1.0,
                                topBeam.axis === 'z' ? 'z' : 'x'
                            );
                        }
                    }
                }
            }

            // 2. CARGO DEFORMATION — only long steel decks (flat rack / platform). Closed ISO boxes
            // stay rigid; applying Euler bending to nested pad-eyes/OOG crates tore the model apart.
            const cargoL = Math.max(1.0, state.L || 12.0);
            const I_cargo = 2.5e-4; // m^4 (longitudinal steel I-beams of flatrack / chassis)
            const J_cargo = 1.0e-4; // m^4
            const cargoFlexTypes = { flatrack: 1, platform: 1 };
            const cargoCanFlex = !!cargoFlexTypes[state.cargoType];

            if (airborne && cargoCanFlex) {
                // Flat rack / platform decks: Euler-Bernoulli sag + Saint-Venant twist under eccentric CoG.
                const F_cargoN = totalCargoWeightN;
                const cogEccentricityM = Math.hypot(state.cogZ || 0, (state.cogX || 0) * 0.5);
                targetTorqueNm = totalCargoWeightN * cogEccentricityM;

                if (StructClass) {
                    const cargoStruct = new StructClass(cargoL, I_cargo, J_cargo, 200, 79.3);
                    const cargoState = cargoStruct.computeDeformationState(F_cargoN, 0, targetTorqueNm);
                    targetCargoDeflectionMm = cargoState.maxBendingDeflectionMm;
                    targetCargoTwistDeg = cargoState.maxTorsionalTwistDeg;
                    // Warp only the named deck mesh if present; never the full cargoRoot (pad-eyes/OOG tear).
                    const deck = (typeof cargoRootGroup !== 'undefined' && cargoRootGroup)
                        ? (cargoRootGroup.getObjectByName('flatRackDeck')
                            || cargoRootGroup.getObjectByName('FlatRack_Deck')
                            || cargoRootGroup.getObjectByName('platformDeck'))
                        : null;
                    if (deck && typeof cargoStruct.applyMeshDeformation === 'function') {
                        cargoStruct.applyMeshDeformation(
                            deck, F_cargoN, 0, targetTorqueNm, Math.min(6, visScale), 'x'
                        );
                    }
                }
            } else if (StructClass && typeof cargoRootGroup !== 'undefined' && cargoRootGroup) {
                const deck = cargoRootGroup.getObjectByName('flatRackDeck')
                    || cargoRootGroup.getObjectByName('FlatRack_Deck')
                    || cargoRootGroup.getObjectByName('platformDeck');
                if (deck) {
                    const cargoStruct = new StructClass(cargoL, I_cargo, J_cargo, 200, 79.3);
                    cargoStruct.applyMeshDeformation(deck, 0, 0, 0, 1.0, 'x');
                }
            }

            // Smooth updates to telemetry data
            const smoothFactor = Math.min(1.0, 12 * (frameDt || 0.016));
            const sd = phy.structuralDeformation;
            sd.cargoDeflectionMm += (targetCargoDeflectionMm - sd.cargoDeflectionMm) * smoothFactor;
            sd.cargoTwistDeg += (targetCargoTwistDeg - sd.cargoTwistDeg) * smoothFactor;
            sd.beamDeflectionMm += (targetBeamDeflectionMm - sd.beamDeflectionMm) * smoothFactor;
            sd.beamTwistDeg += (targetBeamTwistDeg - sd.beamTwistDeg) * smoothFactor;
            sd.spreaderAmplification = targetSpreaderAmp;
            sd.eccentricTorqueNm += (targetTorqueNm - sd.eccentricTorqueNm) * smoothFactor;
        }

