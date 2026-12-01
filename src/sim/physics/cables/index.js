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
