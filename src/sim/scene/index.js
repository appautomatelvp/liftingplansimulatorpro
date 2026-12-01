// @purpose: Điểm gom xuất các module tách từ src/sim/scene.js (Strangler Fig Wave 9) nối qua GFX.SceneModules
export {
  initMaterials,
  getDynamicSlingMaterial
} from './MaterialsAndSlingFactory.js';
export {
  applyCADFeatureEdges,
  createStudioEnvironmentMap
} from './CadEdgesAndStudioEnv.js';
export { initScene } from './SceneBootstrap.js';
export {
  createCircularGroundGeometry,
  groundSurfaceY,
  supportY,
  supportNormal,
  boxCorners
} from './TerrainGeometryAndSupport.js';
export {
  SCENE_LABELS,
  GROUND_LABELS,
  buildWorld
} from './WorldEnvironmentBuilder.js';
export {
  buildMobileTelescopicCrane,
  buildCrawlerCrane
} from './MobileAndCrawlerCraneBuilder.js';
export {
  buildGantryCrane,
  buildCraneVehicle,
  warmUpCraneModels
} from './CraneVehicleFactory.js';
export {
  createTelescopicBoomMesh,
  createLatticeBoomMesh
} from './CraneBoomGeometryBuilders.js';
export {
  buildPullDirectionCompass3D,
  isContainerFamilyCargo,
  invalidateContainerHomePad,
  ensureContainerHomePadGroup,
  updateContainerHomePadMarks
} from './CompassAndHomePadMarks.js';
