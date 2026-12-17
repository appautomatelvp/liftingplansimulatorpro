/**
 * ============================================================================
 * SAFELIFT3D - CAE INDUSTRIAL PHYSICS ARCHITECTURE
 * Core Four-Module System Architecture Entry Point
 * ============================================================================
 */

export { AssetManager } from './AssetManager.js';
export { RiggingPlanner } from './RiggingPlanner.js';
export { SimulationEngine } from './SimulationEngine.js';
export { AnalysisHUD } from './AnalysisHUD.js';
export { EngineeringEngine } from './EngineeringEngine.js';
export { RopeConstraint } from './RopeConstraint.js';
export { LiftPlanModel } from './LiftPlanModel.js';
export {
    resolveSlingDesignSafetyFactor,
    resolveSlingMaterialLabel,
    buildSpecializedLiftSchedules,
    renderSpecializedSchedulesHTML
} from './LiftPlanSpecScheduleBuilder.js';
export { renderComprehensiveLiftPlanHTML } from './LiftPlanReportRenderer.js';
export { ASSET_SPECS, getAssetSpec } from './AssetSpecs.js';
export { AssetPipeline } from './AssetPipeline.js';
export { AssetLoaders } from './AssetLoaders.js';
export { HullOptimizer } from './HullOptimizer.js';
export { AssemblyEngine, COMPOSITE_PRESETS } from './AssemblyEngine.js';
export { CraneLoadChartEngine, CRANE_MODELS } from './CraneLoadChartEngine.js';
export { DEFAULT_HOOK_ENVELOPE, normalizeHookEnvelope, evaluateHookEnvelope } from './HookEnvelopeEngine.js';
export {
    REFERENCE_BADGE_VI,
    REFERENCE_BADGE_EN,
    ENGINEERING_DISCLAIMER_VI,
    ENGINEERING_DISCLAIMER_EN,
    DEMO_AUDIO_CREDIT_VI,
    DEMO_AUDIO_CREDIT_EN,
    getReferenceBadge,
    getEngineeringDisclaimer,
    getDemoAudioCredit,
    renderDisclaimerHtml
} from './EngineeringDisclaimer.js';
export {
    LEGACY_LIGHTING_PRESET_ALIASES,
    LEGACY_ASSET_ID_ALIASES,
    normalizeLightingPresetId,
    normalizeLegacyRiggingId,
    sanitizeThirdPartyBrandText,
    normalizeLegacySnapshot
} from './NeutralBrandAliases.js';
export {
    HITCH_MODES,
    evaluateHitchMode,
    computeChainHoistCoGTrim,
    EXPERT_RIGGING_PLAYBOOKS
} from './HitchAndPlaybookEngine.js';
export {
    analyzeGearFleetInspection,
    generateInspectionPlanCsv,
    generateInspectionPlanReportHtml
} from './EnterpriseInspectionPlanner.js';
export {
    DEFAULT_MISSION_PRESETS,
    normalizeMissionWaypoints,
    buildMissionTimeline,
    sampleMissionAtTime
} from './LiftMissionEngine.js';
export {
    PORT_OBSTACLE_PRESETS,
    evaluateTaglineSafety,
    computeMinObstacleClearance
} from './TaglineAndObstacleEngine.js';
export {
    DEFAULT_DUAL_HOOK_CONFIG,
    evaluateDualHookLift
} from './DualHookTandemEngine.js';
export {
    ISO_FAMILIES,
    ISO_CONTAINER_CATALOG,
    ISO_CODE_LIST,
    getIsoFamilyById,
    listIsoSpecsByFamily,
    isIsoContainerCargoType,
    getIsoContainerSpec,
    isOpenTopTarpIsoSpec,
    isHardTopIsoSpec,
    isOogCapableIsoSpec,
    getIsoTwistlockSpan,
    resolveIsoSpecFromState,
    resolveContainerGlbUrl,
    buildIsoLibraryPresets,
    listAll46GlbUrls,
    listAll23GlbUrls
} from './IsoContainerCatalog.js';
export { GroundPressureEngine, SOIL_BEARING_LIBRARY, COMMERCIAL_MAT_PRESETS } from './GroundPressureEngine.js';
export { ElasticSlingEngine, SLING_MATERIALS, SLING_COLOR_TABLE, getSlingColorSpec, getSlingPhysicalSpec } from './ElasticSlingEngine.js';
export { PhysicalCableSolver } from './PhysicalCableSolver.js';
export { DeformableSteelStructure } from './DeformableSteelStructure.js';
export { evaluateShackleComponentLoad } from './LocalizedHardwareStress.js';
export { RIGGING_DICTIONARY, getDictionaryEntry } from './RiggingDictionary.js';
export { RIGGING_EQUIPMENT_CATALOG, getRiggingEquipmentGroup } from './RiggingEquipmentCatalog.js';
export { detectAntiGravitySlackArchSI, solveObstacleAwareGravityDrapeSI } from './SlackGravityDrapeSolver.js';
export { evaluateLongContainerRiggingHazard } from './ContainerSpanRiggingSafetyRule.js';

// Physics Engine Modern Architecture — QUARANTINED (ADR-003). Live solver = src/sim/physics.
export {
    PhysicsWorldManager,
    FixedStepLoop,
    ConstraintGraph,
    IPhysicsBackend,
    CannonBackend,
    loadRapierBackend,
    G_ACCEL,
    TONNE,
    E_MODULUS,
    MATERIAL_DAMPING,
    SAFETY_FACTOR
} from './physics-world/index.js';
export const __experimental = Object.freeze({
    physicsWorld: true,
    note: 'PhysicsWorldManager / Rapier / Cannon are not the live UI step loop. See docs/architecture/adr/ADR-003-physics-quarantine.md'
});


export { UnilateralCableConstraint } from '../rigging/constraints/UnilateralCableConstraint.js';
export {
    ShackleConstraint,
    EyeboltConstraint,
    PlateClampConstraint,
    ContainerTwistlockConstraint,
    BeamMechanicsModel
} from '../rigging/constraints/HardwareConstraint.js';
export { CornerProtectorModel } from '../rigging/constraints/CornerProtectorModel.js';
export { DestructionSolver } from '../simulation/destruction-manager/DestructionSolver.js';
export { SensorEngine } from '../telemetry/sensor-engine/SensorEngine.js';

export {
    MANIFEST_SCHEMA_VERSION,
    ASSET_ROLES,
    ORIGIN_RULES,
    MATERIAL_CLASSES,
    COLLIDER_SHAPES,
    PORT_TYPES,
    PORT_GENDERS,
    createDefaultManifest,
    validateAssetManifest,
    serializeAssetManifest
} from './AssetManifestSchema.js';
export {
    MIN_PIN_CLEARANCE_MM,
    arePortTypesCompatible,
    computeSteelContactOffsetM,
    evaluatePortConnection,
    computeMatedPortPosition
} from './PortCompatibilityEngine.js';

export {
    RAIN_WET_THRESHOLD_MM_H,
    FRICTION_PAIR_TABLE,
    getContactFriction,
    computeSharpEdgeDerating
} from './MaterialFrictionMatrix.js';

export {
    collectActiveSolidObstaclesSI,
    solveConvexEdgeCableDeflection,
    deflectSlackPolylineOutsideObstaclesSI,
    resamplePolylinePreservingKinksSI
} from './ConvexEdgeCableDeflectionSolver.js';

export { normalizeLiftPlanData } from './LiftPlanDataNormalizer.js';
export {
    PORT_STOCK_SLING_LENGTHS_M,
    MARKET_SLING_RATINGS_T,
    solveOptimalPortSlingLength,
    ensureSafeRatedSwlT,
    solveMarketRiggingDimensions,
    solveMarketShackleSpec
} from './PortSlingLengthOptimizer.js';
export {
    STS_SUB_RIG_MODES,
    isFixedFrameQcEquipment,
    normalizeQcSubRigMode,
    resolveDefaultQcSubRigMode,
    computeSwivelledRamshornHornsLocal,
    assignCornersToSwivelledHorns,
    solveQcSpecialRigLayout
} from './sts/StsHookBeamRigSolver.js';

// International Standards & Engineering Rule Engine
export * as Standards from './standards/index.js';
export {
    resolveSling,
    migrateSlingRecord,
    normalizeGrade,
    normalizeSlingType,
    getSlingDiameterCatalog,
    computeWireRopeSpec,
    computeChainSpec,
    computeSyntheticSlingSpec,
    computeShackleSideDerate,
    computeShackleMassKg,
    validateShackleGeometry,
    checkLiftingBeam,
    checkSpreaderBar,
    evaluateAngleStatus,
    lafOf,
    STEEL_GRADES,
    DESIGN_CATEGORIES,
    CHAIN_GRADES,
    BLOCKED_CHAIN_GRADES
} from './standards/index.js';
