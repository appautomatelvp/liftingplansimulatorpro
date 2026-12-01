/**
 * physics/beams_seed — seed beams, cable graph, contacts, XPBD solver façade
 * Split from legacy god-file (strangler Phase 2 + Wave 7). Shared scope via assemble.
 */
        const _beamsDeps = {
            get THREE() { return THREE; },
            get state() { return state; },
            get phy() { return phy; },
            get RIG() { return typeof RIG !== 'undefined' ? RIG : null; },
            get GFX() { return typeof GFX !== 'undefined' ? GFX : null; },
            get CAE() { return typeof CAE !== 'undefined' ? CAE : null; },
            get G_EARTH() { return G_EARTH; },
            get HOOK_MASTER_OFFSET_Y() { return typeof HOOK_MASTER_OFFSET_Y === 'number' ? HOOK_MASTER_OFFSET_Y : -0.56; },
            get STS_TWISTLOCK_FOOT_Y() { return typeof STS_TWISTLOCK_FOOT_Y === 'number' ? STS_TWISTLOCK_FOOT_Y : -0.34; },
            get STS_TWISTLOCK_TIP_BELOW() { return typeof STS_TWISTLOCK_TIP_BELOW === 'number' ? STS_TWISTLOCK_TIP_BELOW : 0.08; },
            get scene() { return typeof scene !== 'undefined' ? scene : null; },
            get spreaderRootGroup() { return typeof spreaderRootGroup !== 'undefined' ? spreaderRootGroup : null; },
            get activeCargoVisual() { return typeof activeCargoVisual !== 'undefined' ? activeCargoVisual : null; },
            get cargoRootGroup() { return typeof cargoRootGroup !== 'undefined' ? cargoRootGroup : null; },
            get cogIndicatorGroup() { return typeof cogIndicatorGroup !== 'undefined' ? cogIndicatorGroup : null; },
            get dunnageGroup() { return typeof dunnageGroup !== 'undefined' ? dunnageGroup : null; },
            get customBeamMeshes() { return typeof customBeamMeshes !== 'undefined' ? customBeamMeshes : null; },
            get simAudio() { return typeof simAudio !== 'undefined' ? simAudio : null; },
            get clampBeamAboveCargoRoof() { return clampBeamAboveCargoRoof; },
            get alignBasketBars() { return alignBasketBars; },
            get isStsDirectAttach() { return typeof isStsDirectAttach === 'function' ? isStsDirectAttach : null; },
            get seatStsSpreaderToCargo() { return typeof seatStsSpreaderToCargo === 'function' ? seatStsSpreaderToCargo : null; },
            get supportY() { return typeof supportY === 'function' ? supportY : null; },
            get supportNormal() { return typeof supportNormal === 'function' ? supportNormal : null; },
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
            get stsSpreaderSizeIndependent() { return typeof stsSpreaderSizeIndependent === 'function' ? stsSpreaderSizeIndependent : null; },
            get resolveStsFitToCargo() { return typeof resolveStsFitToCargo === 'function' ? resolveStsFitToCargo : null; },
            get rebuildSpreaderVisuals() { return typeof rebuildSpreaderVisuals === 'function' ? rebuildSpreaderVisuals : null; },
            get setSymmetricLugsFromDimensions() { return typeof setSymmetricLugsFromDimensions === 'function' ? setSymmetricLugsFromDimensions : null; },
            get stsLockedYawRad() { return typeof stsLockedYawRad === 'function' ? stsLockedYawRad : null; },
            get softLockYawQuat() { return softLockYawQuat; },
            get cargoShellTopRaw() { return cargoShellTopRaw; },
            get getLPBoundingSpan() { return typeof getLPBoundingSpan === 'function' ? getLPBoundingSpan : null; },
            get spanBase() { return spanBase; },
            get lowerPlanOffset() { return lowerPlanOffset; },
            get cableIsBroken() { return cableIsBroken; },
            get nominalSpreaderYawDeg() { return nominalSpreaderYawDeg; },
            get isoCornerHoleHalf() { return typeof isoCornerHoleHalf === 'function' ? isoCornerHoleHalf : null; },
            get clearTwinFallenHalves() { return clearTwinFallenHalves; },
            get ensureCableBreakState() { return typeof ensureCableBreakState === 'function' ? ensureCableBreakState : null; },
            get syncPoseLockUI() { return typeof syncPoseLockUI === 'function' ? syncPoseLockUI : null; },
            get isHoistRising() { return typeof isHoistRising === 'function' ? isHoistRising : null; },
            get isHoistLowering() { return typeof isHoistLowering === 'function' ? isHoistLowering : null; },
            get cargoHoistRates() { return typeof cargoHoistRates === 'function' ? cargoHoistRates : null; },
            get L() { return typeof L === 'function' ? L : null; },
            get hoistHookInvMass() { return hoistHookInvMass; },
            get hoistHookInvMassPos() { return hoistHookInvMassPos; },
            get hoistPushHook() { return hoistPushHook; },
            get hoistKickHook() { return hoistKickHook; },
            get cableInvMass() { return cableInvMass; },
            get alphaFromTorque() { return alphaFromTorque; },
            get beamOuterDiameter() { return beamOuterDiameter; },
            get memberDiameter() { return memberDiameter; },
            get beamCargoContactPad() { return beamCargoContactPad; },
            get pushOutOfCargoShellWorld() { return pushOutOfCargoShellWorld; },
            get clampHookOutOfSolids() { return clampHookOutOfSolids; },
            get advanceHook() { return advanceHook; },
            get applyCargoAerodynamics() { return applyCargoAerodynamics; },
            get applyGyroscopicTerm() { return applyGyroscopicTerm; },
            get applyBeamAerodynamics() { return applyBeamAerodynamics; },
            get integrateBrokenCableStubs() { return integrateBrokenCableStubs; },
            get inertiaInverseAboutCog() { return inertiaInverseAboutCog; },
            get stepWindField() { return stepWindField; },
            get resolveFlatRackFallenOogContacts() { return resolveFlatRackFallenOogContacts; },
            get publishAeroTelemetry() { return publishAeroTelemetry; },
            get publishHoistTelemetry() { return publishHoistTelemetry; },
            get legSwl() { return legSwl; },
            get noteCableSnap() { return typeof noteCableSnap === 'function' ? noteCableSnap : null; },
            get initCableBreak() { return typeof initCableBreak === 'function' ? initCableBreak : null; }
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
        function syncHookToRigTaut() { return GFX.BeamPhysicsModules.syncHookToRigTaut(_beamsDeps); }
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
        function runXpbdFrame(frameDt) { return GFX.BeamPhysicsModules.runXpbdFrame(frameDt, _beamsDeps); }
        function stepStructuralDeformation(frameDt) { return GFX.BeamPhysicsModules.stepStructuralDeformation(frameDt, _beamsDeps); }

        if (typeof window !== 'undefined') {
            Object.assign(window, {
                seatStsSpreaderToCargo, syncHookToRigTaut, ensureTwinCogMarkers,
                twinHalfLocalCog, twinOuterToCogLever, stsTwinCableMode,
                stsLegsGeometricallyTaut, cargoHasIntactLoadLegs, cargoAabbClearance,
                detachTwinHalfIfCut, checkTwinHalfDetachment, stepTwinFallenHalves,
                twinCableFlareTargetPitch, twinCableInnerBottomOutward, twinCableGeometricSep,
                twinCableFrictionParams, twinHalfPose, twinHalfMatrix,
                placeTwinHalfAboutOuterPivot, applyStsTwinCableFlareVisual, syncTwinCableLugsFromFlare,
                twinCableContactLocals, twinInnerBottomLocals, twinInnerBottomWorldMinY,
                twinPitchToPlantInner, clampTwinInnerToesPenetration, stepStsTwinCableFlare,
                clearStsTwinCableFlareState, twinTwentyLayout
            });
        }
