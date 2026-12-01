// @purpose: Điểm gom xuất các module tách từ src/sim/physics/beams_seed.js (Strangler Fig Wave 7) nối qua GFX.BeamPhysicsModules
export {
  seedBeamsFromKinematic,
  attachWorld,
  preserveOtherCables,
  pickSpreaderPos,
  placeExtraPicks,
  appendUserCables,
  holdCableLengths
} from './BeamSeedingAndAttach.js';
export {
  syncCableRest,
  applyBeamVisuals
} from './BeamRestAndVisuals.js';
