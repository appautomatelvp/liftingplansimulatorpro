// @purpose: Chỉ mục xuất tập trung các mô-đun đồ họa & dựng hình 3D PBR công nghiệp của SafeLift3D
export { SceneRenderer, QUALITY_TIERS, disposeObject3D } from './SceneRenderer.js';
export { captureLiftPlanMultiViews } from './LiftPlanMultiViewCapture.js';
export { EnvironmentManager, LIGHTING_PRESETS } from './EnvironmentManager.js';
export {
  STUDIO_DARK_PRESET,
  buildStudioSoftboxScene,
  createStudioSoftboxEnvMap,
  drawStudioSoftboxHighlightsOnCanvas,
  createAdaptiveDprController
} from './StudioLightingRig.js';
export { PBRMaterialFactory } from './PBRMaterialFactory.js';
export { computeMechanicalStressVisual, resolveStressTintedMaterial } from './pbr/StressPBRMaterials.js';
export {
  INDUSTRIAL_FINISH_PROFILES,
  applyUndersideShading,
  applyDistanceDetailFade,
  applyBalancedIndustrialFinish
} from './pbr/StudioFinishUpgrader.js';
export { applyGroundHorizonFade } from './GroundHorizonFade.js';
export { TECH_GRID_THEMES, createTechGridFloor, createSoftContactShadowPlane } from './TechGridFloor.js';
export {
  AAA_FLOOR_FPS,
  AAA_INTERVENTION_FPS,
  AAA_HYSTERESIS_SEC,
  resolveSharpnessLockedDpr,
  resolveAaa40FpsBootProfile,
  enforceSceneTextureAnisotropy,
  createAaaFrameBudgetAndSharpnessGovernor
} from './AaaFrameBudgetAndSharpnessGovernor.js';
export {
  computeTightFocusActiveBounds,
  snapSunShadowFrustumToTexels,
  updateTightFocusSunShadows,
  syncGtaoActiveClipBox,
  configureIndustrialGtaoPass
} from './TightFocusShadowAndGtaoRig.js';
export { getOrCreateSkyCloudNoiseTexture, getSmoothWindCloudTexture } from './SmoothSkyCloudGenerator.js';
export {
  prewarmSpawnedSubtree,
  notifyAssetSwapTransition,
  consumeAssetSwapFrameBudget
} from './AssetSpawnPrewarmAndSpikeGuard.js';
export {
  PORT_FOG_MIN_NEAR_M,
  TECH_GRID_3D_REALISTIC_OPACITY,
  SELECTIVE_BLOOM_MIN_THRESHOLD,
  buildPortQuayConcreteMaps,
  createPortQuayPbrMaterial,
  syncPortQuayRainWetness,
  syncPortQuayGeologyStyle,
  resolveTechGrid3DOpacity,
  sanitizeCrystalClearPortAtmosphere
} from './PortQuayPbrGroundBuilder.js';
export { createPortJobsitePerimeterProps } from './PortJobsitePerimeterProps.js';
export { createPortLivingEnvironmentRig } from './PortLivingEnvironmentAndBanksmenRig.js';
export { createPortQuayWaterfrontRig, QUAY_WATERFRONT_EDGE_Z, WATER_LEVEL_Y } from './PortQuayWaterfrontRig.js';
export {
  syncCameraProjectionSize,
  createDualProjectionController,
  createSmoothCameraAnimator,
  createQuickStudioThemeController
} from './OrthoCameraBridge.js';
export { buildSteelPipeCargoMesh, buildProceduralCoachBusMesh } from './SpecialtyCargoMeshes.js';
export { loadNeutralCoachCargoAsset, mountFittedVehicleCargoClone } from './VehicleCargoAssetLoader.js';
export { buildCustomCargoGroup } from './CustomCargoMeshBuilder.js';
export { tagCargoStructuralParts, collectBreakableParts } from './CargoPartStrengthRegistry.js';
export { sealSolidCargoShell } from './SolidShellSealer.js';
export {
  clampToneSettings,
  buildCanvasFilterCss,
  applyToneSettingsToCanvas,
  bindGraphicsToneControls,
  loadSavedToneSettings,
  saveToneSettings
} from './GraphicsToneHelper.js';
export {
  CRANE_MAT_PRESETS,
  readJobsiteVisualConfig,
  rebuildDunnageVisual3D,
  syncCraneOutriggerMats3D,
  evaluateDunnageSupportSurface,
  sampleDunnageContactPointsForCargo
} from './JobsiteSiteVisuals.js';
export { setGroundSlopeVisualSmooth } from './SmoothGroundSlope.js';
export {
  computeElevationMarkers,
  createElevationRulerTool
} from './ElevationRulerTool.js';
export { pickBestElevationHoverPoint, buildRulerHoverInputs } from './ElevationRulerMath.js';
export { classifySlingAngleZone, computeSlingAngleArcData, createSlingAngleGizmo } from './SlingAngleGizmo.js';
export { computeVectorLength, classifyForceColorHex, getSlingAngleTooltip, createForceVectorField } from './ForceVectorField.js';
export { createCoGAxisHandles, buildCogDragPlane, applyCogDragDelta, syncCogDragShiftMode } from './CoGGizmoHelper.js';
export { createCogFaceProjectionGroup, updateCogFaceProjections } from './CoGFaceProjection.js';
export {
  resolveBrandStencilText,
  getOrCreateBrandDecalTexture,
  getOrCreateBrandDecalMaterial,
  stampCraneBrandDecals,
  stampHookBrandDecals,
  stampSpreaderBrandDecals,
  stampCargoBrandPlate
} from './BrandDecalHelper.js';
export { createIdleFrameGovernor } from './IdleFrameGovernor.js';
export { detectGpuHardwareProfile, createShadowFreezeController } from './ShadowFreezeAndGpuProfile.js';
export { defineLazyMaterial, defineLazyMaterials, isMaterialInstantiated, disposeGeometriesOnly } from './pbr/LazyPBRRegistry.js';
export {
  stripContainerWeathering,
  getCachedIsoContainerClone,
  loadIsoContainerGlb,
  clearIsoContainerGlbCache
} from './IsoContainerGlbLoader.js';
export {
  CONTAINER_PAINT_SWATCHES,
  PAINTABLE_BODY_MATS,
  STENCIL_TEXT_MATS,
  computeRelativeLuminance,
  computeContrastRatio,
  resolveContrastInkHex,
  applyContainerPaintAndContrast
} from './ContainerPaintAndContrast.js';
export {
  REALISTIC_CONTAINER_COLORS,
  detectSceneBgMode,
  getSmartPaletteForContainer,
  isColorAllowedForContext,
  resolveSmartColorForContext,
  getColorPolicyNotice
} from './SmartContainerColorPolicy.js';
export {
  getTransportDeckSupportY,
  getCachedTransferLayout,
  syncTransportRigsInScene,
  clearTransportFleetGroup
} from './TransportRigBuilder.js';
export * as SpecialtyMeshes from '../sim/cargo/meshes/index.js';
export * as LibraryModules from '../sim/library/modules/index.js';
export * as SessionModules from '../sim/session/modules/index.js';
export * as PresetModules from '../sim/session/presets/index.js';
export * as GearModules from '../sim/gear/modules/index.js';
export * as HookPoolModules from '../sim/rigging/pool/index.js';
export * as BeamPhysicsModules from '../sim/physics/beams/index.js';
export * as CableBreakModules from '../sim/physics/cables/index.js';
export {
  nextAnimationFrame,
  runTimeSlicedPipeline,
  supportsParallelShaderCompile,
  compileSceneShadersAsync,
  emitLoadingSignal
} from './AsyncTimeSlicedPrewarmer.js';
export {
  pruneEnclosedInteriorSubMeshes,
  applySelectiveBackfaceAndMicroShadow,
  optimizeAssetPolygonsAndCulling,
  applyDistanceMicroLodCulling
} from './InteriorPolygonPrunerAndCuller.js';
export {
  collectDynamicExcludeSet,
  batchStaticSiblingMeshes
} from './RigidGroupStaticBatcher.js';
export {
  NATIVE_1080P_MAX_MEGAPIXELS,
  resolveNative1080pPixelBudgetDpr,
  resolveSmartMaterialAnisotropy,
  createNative1080p58FpsPacer
} from './Native1080p60FpsBudgetHelper.js';
export {
  DUST_POOL_CAPACITY,
  SPARK_POOL_CAPACITY,
  getOrCreateImpactVfxPool,
  stepImpactVfxPool
} from './vfx/InstancedImpactSmokeAndSparksPool.js';
export { clearTandemCompanionCargo, syncTandemCompanionCargo } from './sts/TandemCompanionContainerHelper.js';
export {
  stampIsoContainerBrandStencils,
  stampExtendedSpreaderBrandStencils,
  stampFleetRigBrandStencils
} from './DiegeticBrandPlacementHelper.js';
export * as SceneModules from '../sim/scene/index.js';
