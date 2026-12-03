// @purpose: Điểm gom xuất các module tách từ src/sim/physics/cables_break.js (Strangler Fig Wave 8) nối qua GFX.CableBreakModules
export {
  placeLiftPoints,
  spreaderLocalAnchor,
  slingAnchorWorld,
  padEyeRingWorld,
  cargoShackleScale,
  slingCrownWorld,
  lugEyeWorld,
  hasExplicitCableLength,
  cascadedSubBeamHalfSpan,
  cascadedTopOffsetY
} from './LiftPointAnchorsAndSpecs.js';
export {
  effectiveSlingType,
  legRestLength,
  autoSlingWll,
  evenTon,
  evenMm,
  slingSafetyFactor,
  autoSizeGearForLoad,
  relieveCableOverstretch
} from './GearAutoSizingAndOverstretch.js';
export {
  legSwl,
  upperSwl,
  activeUpperIndexes,
  cableInvMass,
  solve3,
  verticalShares,
  upperAnchorWorld,
  gearCableRecord,
  estimateCableMassKg
} from './CableSwlAndStaticShares.js';
export {
  estimateCableSnapRecoil,
  initCableBreak,
  ensureCableBreakState,
  clearCableBreak
} from './CableBreakLifecycle.js';
export {
  settleBrokenTipOnSolids,
  stepFreeRopeTip,
  applyHangingStubPull,
  integrateBrokenCableStubs
} from './BrokenCableStubDynamics.js';
export {
  releaseSnapImpulse,
  releaseRigForCableFailure,
  applyLostFrameBranchMoment,
  noteCableSnap
} from './CableSnapImpulseAndNotice.js';
export {
  spawnSnapSparks,
  ensureForceFlowGroup,
  cableForcePathPoints,
  spawnCableForceFlow,
  updateCableForceFlows,
  syncCableForceFlowTriggers
} from './SnapSparksAndForceFlow.js';
export { publishXpbdLoads } from './XpbdLoadPublisher.js';
export {
  publishCableLoads,
  inertiaInverseAboutCog,
  applyInertiaInverse,
  alphaFromTorque,
  hoistSpeedScaleFactor,
  cargoHoistRates,
  winchSpeedForLoad,
  stsSpreaderHoistRates,
  hoistHoldSpeed,
  isHoistRising,
  isHoistLowering
} from './CableLoadAndInertiaHoist.js';
