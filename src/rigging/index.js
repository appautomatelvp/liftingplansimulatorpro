// @purpose: Điểm xuất tập trung (barrel export) các module hình học, đồng bộ cơ khí và vật lý dây treo dưới móc
export * from './riggingConstants.js';
export * from './FourPointLiftReference.js';
export * from './ElasticFourPointSolver.js';
export * from './HierarchicalNaming.js';
export * from './CableTelemetryMapper.js';
export * from './HardwareBearingTracker.js';
export * from './RiggingPhysicsSolver.js';
export * from './CompoundColliders.js';
export * from './LoadPathGravity.js';
export * from './CollisionMaterialSolver.js';
export * from './BrokenCableWhipXPBD.js';
export * from './BrokenCableSegmentCCD.js';
export * from './CableMaterialBehavior.js';
export * from './RigidInertialDynamics.js';
export * from './TrueMeshSurfaceContact.js';
export * from './StsSpreaderRealism.js';
export * from './StsUnifiedPhysicsAdapter.js';
export * from './SlackCatenaryArc.js';
export * from './HStyleLiftingBeam.js';
export * from './PretensionSolver.js';
export * from './SlingPerfHelper.js';
export * from './SlingStaticDrawCache.js';
export * from './RuptureTelemetryCalculator.js';
export * from './UnifiedEnvironmentSync.js';
export * from './NormalHoistPhysicsSync.js';
export * from './InextensibleCableGuard.js';
export * from './CableArcLengthGuard.js';
export * from './SolidCollisionGuard.js';
export * from './CableSurfaceWrapSolver.js';
export * from './CargoShapeColliderFactory.js';
export * from './CargoPhysicsProfileRegistry.js';
export * from './ImpactDestructionFX.js';
export * from './CraneTippingAndCollision.js';
export * from './WebbingSlingMeshBuilder.js';
export * from './UnifiedHoistProfile.js';
export * from './FlatRackLashingPhysics.js';
export * from './FlatRackLashingPocketLocator.js';
export * from './ReplayRecorder.js';
export * from './PartContactDetector.js';
export * from './FractureDebrisPhysics.js';
export * from './TwoWayCableCoupler.js';
export * from './DynamicRuptureHandler.js';
export * from './BreakableJointFracture.js';
export { syncShacklesToLiveAnchors } from './UnifiedCableSync.js';
export { computeCoplanarShackleBasis, computeCoplanarShackleQuaternion, resolveBeamLugHoleAxisLocal } from './UnifiedShackleSync.js';
export { computeSustainedSlingTensionN, syncRiggingChainCoherence, measureRiggingChainCoherence } from './DemoRiggingCoherenceSync.js';
export { applyAsymmetricBeamCutPhysics, ensureAsymmetricBeamSubstepHook, applyXpbdAsymmetricBeamRoll, resolveAsymmetricSnugTakeupM } from './AsymmetricBeamCutTorqueSync.js';
export { resolveStableChainEndNormal, resolveAttachedSlingSelfWeightPullN, resolveLiveHookMasterSeatWorld } from './ChainNormalStabilityAndInterlock.js';
export {
  resetMechanicalBearingStates,
  stepDampedShackleBearing1Dof,
  stabilizePadeyePinAxis,
  computeSeamlessSlackTautBlend,
  computeBishopParallelTransportFrames,
  stabilizeSlingPolylineMicroJitter
} from './MechanicalBearingAndJitterGuard.js';
export {
  detectAntiGravitySlackArchSI,
  solveObstacleAwareGravityDrapeSI
} from '../core/SlackGravityDrapeSolver.js';
export {
  collectActiveSolidObstaclesSI,
  solveConvexEdgeCableDeflection,
  deflectSlackPolylineOutsideObstaclesSI,
  resamplePolylinePreservingKinksSI
} from '../core/ConvexEdgeCableDeflectionSolver.js';
export {
  getActiveDentGroovesMap,
  getCableStictionMap,
  resetBearingCrushAndStiction,
  computeCableEdgeBearingStress,
  syncCableBearingCrush,
  evaluateGearAndWhipCargoImpactCrush,
  getFrameCachedSolidObstaclesSI,
  solveAndApplySlingEdgeDeflection
} from './CableAndGearBearingCrushSync.js';
export {
  enforceBeamZeroCargoPenetration,
  enforceHookZeroCargoAndBeamPenetration,
  computeSolidCargoTopAtXZ
} from './GearOnCargoSolidRestSolver.js';
export {
  getShortLinkChainSpec,
  computeRingInterlockPose,
  computeMasterLinkSaddleSeats,
  smoothAndResampleChainPolyline,
  computeParallelTransportChainFrames
} from '../sim/rigging/pool/ChainLinkInterlockMath.js';
import * as RiggingPhysicsSolver from './RiggingPhysicsSolver.js';
import * as riggingUIStore from './riggingUIStore.js';
import * as CollisionMaterialSolver from './CollisionMaterialSolver.js';

export {
  RiggingPhysicsSolver,
  riggingUIStore,
  CollisionMaterialSolver
};
