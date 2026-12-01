// @purpose: Mặt tiền mỏng nối 9 module vật lý đứt cáp, xuất tải XPBD và tốc độ tời (Strangler Fig Wave 8)
/**
 * physics/cables_break — anchors, XPBD loads, snap stubs
 * Split from legacy god-file (strangler Phase 2 + Wave 8). Shared scope via assemble.
 */
        const _cablesDeps = {
            get THREE() { return THREE; },
            get state() { return state; },
            get phy() { return phy; },
            get RIG() { return typeof RIG !== 'undefined' ? RIG : null; },
            get CAE() { return typeof CAE !== 'undefined' ? CAE : null; },
            get HOOK_MASTER_OFFSET_Y() { return typeof HOOK_MASTER_OFFSET_Y === 'number' ? HOOK_MASTER_OFFSET_Y : -0.56; },
            get STS_TWISTLOCK_FOOT_Y() { return typeof STS_TWISTLOCK_FOOT_Y === 'number' ? STS_TWISTLOCK_FOOT_Y : -0.34; },
            get cargoRootGroup() { return typeof cargoRootGroup !== 'undefined' ? cargoRootGroup : null; },
            get padEyeMeshes() { return padEyeMeshes; },
            get hwMeshes() { return hwMeshes; },
            get isStsDirectAttach() { return typeof isStsDirectAttach === 'function' ? isStsDirectAttach : null; },
            get computeRigPose() { return computeRigPose; },
            get pathLeaveArrive() { return pathLeaveArrive; },
            get legRestLength() { return legRestLength; },
            get upperRestLength() { return upperRestLength; },
            get getRigSpec() { return typeof getRigSpec === 'function' ? getRigSpec : null; },
            get tensionQuaternion() { return tensionQuaternion; },
            get orientPadEyeToPin() { return orientPadEyeToPin; },
            get tierPlan() { return tierPlan; },
            get memberSpec() { return typeof memberSpec === 'function' ? memberSpec : null; },
            get getLPBoundingSpan() { return getLPBoundingSpan; },
            get spanBase() { return spanBase; },
            get attachWorld() { return typeof attachWorld === 'function' ? attachWorld : null; },
            get hardwareCrownOffset() { return hardwareCrownOffset; },
            get getHitchFactor() { return typeof getHitchFactor === 'function' ? getHitchFactor : null; },
            get activeUpperIndexes() { return typeof activeUpperIndexes === 'function' ? activeUpperIndexes : null; },
            get cableIsBroken() { return typeof cableIsBroken === 'function' ? cableIsBroken : null; },
            get gearCableRecord() { return typeof gearCableRecord === 'function' ? gearCableRecord : null; },
            get customBeamMeshes() { return typeof customBeamMeshes !== 'undefined' ? customBeamMeshes : null; },
            get alphaFromTorque() { return alphaFromTorque; },
            get G_EARTH() { return G_EARTH; },
            get pushPointClear() { return typeof pushPointClear === 'function' ? pushPointClear : null; },
            get simRandom() { return simRandom; },
            get endVelocity() { return endVelocity; },
            get releaseSnapImpulse() { return releaseSnapImpulse; },
            get simAudio() { return typeof simAudio !== 'undefined' ? simAudio : null; },
            get supportY() { return typeof supportY === 'function' ? supportY : null; },
            get supportNormal() { return typeof supportNormal === 'function' ? supportNormal : null; },
            get cargoRoofAtXZ() { return typeof cargoRoofAtXZ === 'function' ? cargoRoofAtXZ : null; },
            get kickEnd() { return kickEnd; },
            get inertiaInverseAboutCog() { return inertiaInverseAboutCog; },
            get syncPoseLockUI() { return typeof syncPoseLockUI === 'function' ? syncPoseLockUI : null; },
            get cargoComNow() { return cargoComNow; },
            get checkTwinHalfDetachment() { return typeof checkTwinHalfDetachment === 'function' ? checkTwinHalfDetachment : null; },
            get cargoHasIntactLoadLegs() { return cargoHasIntactLoadLegs; },
            get clearStsTwinCableFlareState() { return typeof clearStsTwinCableFlareState === 'function' ? clearStsTwinCableFlareState : null; },
            get applyStsTwinCableFlareVisual() { return typeof applyStsTwinCableFlareVisual === 'function' ? applyStsTwinCableFlareVisual : null; },
            get syncTwinCableLugsFromFlare() { return typeof syncTwinCableLugsFromFlare === 'function' ? syncTwinCableLugsFromFlare : null; },
            get cargoAabbClearance() { return cargoAabbClearance; },
            get spawnSnapSparks() { return spawnSnapSparks; },
            get scene() { return scene; },
            get sling3DPool() { return typeof sling3DPool !== 'undefined' ? sling3DPool : null; }
        };

        function placeLiftPoints() { return GFX.CableBreakModules.placeLiftPoints(_cablesDeps); }
        function spreaderLocalAnchor(i) { return GFX.CableBreakModules.spreaderLocalAnchor(i, _cablesDeps); }
        function slingAnchorWorld(i, rig) { return GFX.CableBreakModules.slingAnchorWorld(i, rig, _cablesDeps); }
        function padEyeRingWorld(i) { return GFX.CableBreakModules.padEyeRingWorld(i, _cablesDeps); }
        function cargoShackleScale(i) { return GFX.CableBreakModules.cargoShackleScale(i, _cablesDeps); }
        function slingCrownWorld(i) { return GFX.CableBreakModules.slingCrownWorld(i, _cablesDeps); }
        function lugEyeWorld(i) { return GFX.CableBreakModules.lugEyeWorld(i, _cablesDeps); }
        function hasExplicitCableLength(item, role) { return GFX.CableBreakModules.hasExplicitCableLength(item, role, state); }
        function cascadedSubBeamHalfSpan() { return GFX.CableBreakModules.cascadedSubBeamHalfSpan(_cablesDeps); }
        function cascadedTopOffsetY(hangerLenM) { return GFX.CableBreakModules.cascadedTopOffsetY(hangerLenM, _cablesDeps); }
        function effectiveSlingType(item) { return GFX.CableBreakModules.effectiveSlingType(item, state); }
        function legRestLength(i, spec) { return GFX.CableBreakModules.legRestLength(i, spec, _cablesDeps); }
        function autoSlingWll(rec, fallback) { return GFX.CableBreakModules.autoSlingWll(rec, fallback, state); }
        function evenTon(x, lo = 2) { return GFX.CableBreakModules.evenTon(x, lo); }
        function evenMm(x, lo = 8) { return GFX.CableBreakModules.evenMm(x, lo); }
        function slingSafetyFactor(type) { return GFX.CableBreakModules.slingSafetyFactor(type); }
        function autoSizeGearForLoad(weightT = state.weight, opts = {}) { return GFX.CableBreakModules.autoSizeGearForLoad(weightT, opts, _cablesDeps); }
        function relieveCableOverstretch(opts = {}) { return GFX.CableBreakModules.relieveCableOverstretch(opts, _cablesDeps); }
        function legSwl(i) { return GFX.CableBreakModules.legSwl(i, state); }
        function upperSwl(i) { return GFX.CableBreakModules.upperSwl(i, state); }
        function activeUpperIndexes() { return GFX.CableBreakModules.activeUpperIndexes(_cablesDeps); }
        function cableInvMass(r, n, quat, invI, invMass) { return GFX.CableBreakModules.cableInvMass(r, n, quat, invI, invMass, _cablesDeps); }
        function solve3(A, b) { return GFX.CableBreakModules.solve3(A, b); }
        function verticalShares(legs, weightT) { return GFX.CableBreakModules.verticalShares(legs, weightT); }
        function upperAnchorWorld(i, rig) { return GFX.CableBreakModules.upperAnchorWorld(i, rig, _cablesDeps); }
        function gearCableRecord(cable) { return GFX.CableBreakModules.gearCableRecord(cable, state); }
        function estimateCableMassKg(cable) { return GFX.CableBreakModules.estimateCableMassKg(cable, state); }
        function estimateCableSnapRecoil(cable, tensionT, massKg) { return GFX.CableBreakModules.estimateCableSnapRecoil(cable, tensionT, massKg, _cablesDeps); }
        function initCableBreak(cable, frac) { return GFX.CableBreakModules.initCableBreak(cable, frac, _cablesDeps); }
        function ensureCableBreakState(cable) { return GFX.CableBreakModules.ensureCableBreakState(cable, _cablesDeps); }
        function clearCableBreak(cable) { return GFX.CableBreakModules.clearCableBreak(cable, _cablesDeps); }
        function settleBrokenTipOnSolids(tip, vel, previous, pad) { return GFX.CableBreakModules.settleBrokenTipOnSolids(tip, vel, previous, pad, _cablesDeps); }
        function stepFreeRopeTip(tip, vel, pin, restLen, dt, opts) { return GFX.CableBreakModules.stepFreeRopeTip(tip, vel, pin, restLen, dt, opts, _cablesDeps); }
        function applyHangingStubPull(end, pin, tip, restLen, massKg, dt, invMass, invI, vCom, omega) { return GFX.CableBreakModules.applyHangingStubPull(end, pin, tip, restLen, massKg, dt, invMass, invI, vCom, omega, _cablesDeps); }
        function integrateBrokenCableStubs(dt, invMass, invI, vCom, omega) { return GFX.CableBreakModules.integrateBrokenCableStubs(dt, invMass, invI, vCom, omega, _cablesDeps); }
        function releaseSnapImpulse(cable) { return GFX.CableBreakModules.releaseSnapImpulse(cable, _cablesDeps); }
        function releaseRigForCableFailure() { return GFX.CableBreakModules.releaseRigForCableFailure(_cablesDeps); }
        function applyLostFrameBranchMoment(cable) { return GFX.CableBreakModules.applyLostFrameBranchMoment(cable, _cablesDeps); }
        function noteCableSnap(cable, message, frac) { return GFX.CableBreakModules.noteCableSnap(cable, message, frac, _cablesDeps); }
        function spawnSnapSparks(origin) { return GFX.CableBreakModules.spawnSnapSparks(origin, _cablesDeps); }
        function ensureForceFlowGroup() { return GFX.CableBreakModules.ensureForceFlowGroup(_cablesDeps); }
        function cableForcePathPoints(cable) { return GFX.CableBreakModules.cableForcePathPoints(cable, _cablesDeps); }
        function spawnCableForceFlow(cable) { return GFX.CableBreakModules.spawnCableForceFlow(cable, _cablesDeps); }
        function updateCableForceFlows(dt) { return GFX.CableBreakModules.updateCableForceFlows(dt, _cablesDeps); }
        function syncCableForceFlowTriggers() { return GFX.CableBreakModules.syncCableForceFlowTriggers(_cablesDeps); }
        function publishXpbdLoads() { return GFX.CableBreakModules.publishXpbdLoads(_cablesDeps); }
        function publishCableLoads() { return GFX.CableBreakModules.publishCableLoads(_cablesDeps); }
        function inertiaInverseAboutCog(mass, L, W, H, cx, cy, cz) { return GFX.CableBreakModules.inertiaInverseAboutCog(mass, L, W, H, cx, cy, cz); }
        function applyInertiaInverse(invM, v) { return GFX.CableBreakModules.applyInertiaInverse(invM, v, THREE); }
        function alphaFromTorque(torqueWorld, quat, invM) { return GFX.CableBreakModules.alphaFromTorque(torqueWorld, quat, invM, THREE); }
        function hoistSpeedScaleFactor() { return GFX.CableBreakModules.hoistSpeedScaleFactor(state, THREE); }
        function cargoHoistRates() { return GFX.CableBreakModules.cargoHoistRates(_cablesDeps); }
        function winchSpeedForLoad() { return GFX.CableBreakModules.winchSpeedForLoad(_cablesDeps); }
        function stsSpreaderHoistRates() { return GFX.CableBreakModules.stsSpreaderHoistRates(_cablesDeps); }
        function hoistHoldSpeed(direction) { return GFX.CableBreakModules.hoistHoldSpeed(direction, _cablesDeps); }
        function isHoistRising() { return GFX.CableBreakModules.isHoistRising(phy); }
        function isHoistLowering() { return GFX.CableBreakModules.isHoistLowering(phy); }

        if (typeof window !== 'undefined') {
            Object.assign(window, {
                cascadedTopOffsetY, cascadedSubBeamHalfSpan, autoSizeGearForLoad,
                evenTon, evenMm, slingSafetyFactor, relieveCableOverstretch,
                updateCableForceFlows, spawnCableForceFlow, syncCableForceFlowTriggers,
                hoistSpeedScaleFactor, cargoHoistRates, stsSpreaderHoistRates,
                hoistHoldSpeed, isHoistRising, isHoistLowering
            });
        }
