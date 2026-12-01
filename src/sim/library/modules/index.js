// @purpose: Điểm gom xuất các module tách từ reconstruction_export.js (Strangler Fig Wave 2) nối qua GFX.LibraryModules
export {
  drawDefaultSampleSilhouetteAndExtrude,
  handle2DImageUploadFor3D,
  rebuild3DFromUploadedImage,
  runAIVision3DReconstruction
} from './Image2DTo3DReconstructor.js';
export {
  showPendingGroupInPreview,
  savePendingCustom3DToLibrary,
  downloadTextFile,
  exportCurrentActive3DToOBJ
} from './Custom3DLibraryExport.js';
export {
  buildAssemblyPartMesh,
  updateAssembly3DPreview,
  saveAssemblyToLibraryAndSim
} from './AssemblyPartsPreview.js';
export { renderAssemblyPartsUI } from './AssemblyPartsUiRenderer.js';
export {
  saveCustomAssetsToLocalStorage,
  restoreCustomAssetsFromLocalStorage,
  switchStudioMode,
  calibratedWeight,
  setDimAndCoG
} from './CustomAssetsAndStudioState.js';
export {
  onWindowResize,
  pushReplaySample,
  stepReplay,
  easeInOutCubic,
  createCameraRuntimeState
} from './ReplayAndResizeLoop.js';
