// @purpose: Điểm gom xuất các module tách từ src/sim/gear/editor.js (Strangler Fig Wave 5) nối qua GFX.GearModules
export {
  createGearRuntimeState,
  freshGear,
  gearIsSelected,
  gearIsCtrlHover,
  gearRecord,
  gearItemLabel,
  gearTitle,
  gearItemKey,
  mainMemberId,
  subMemberIds,
  releaseBeamLengthOverrides,
  clearSlingLengthOverridesForBeamChange
} from './GearCoreAndOverrides.js';
export {
  syncRigFitButton,
  addMemberPick,
  addMemberCable,
  applyUserRig,
  mountUserRigCard,
  saveCurrentRigToLibrary,
  restoreUserRigs,
  appendSpreaderInspector
} from './SpreaderInspectorAndRigLib.js';
export {
  selectedCargoSupportCables,
  selectedRiggingCables,
  selectedRiggingActionText,
  cutSelectedRiggingCables,
  ensureCutHoverMarker,
  clearCutHoverVisual,
  pickSlingCutHit,
  updateCutToolHover
} from './CutToolHoverAndPick.js';
export {
  syncCutToolButton,
  setCutToolActive,
  collapsePanelsForCanvasClick,
  cutFractionAlongCable,
  cutCableAtHit,
  repairSelectedRiggingCables,
  syncGearEditorActionLabels
} from './CutToolActionsAndRepair.js';
export {
  calculateAutoSlingSWL,
  calculateAutoSlingMass,
  createStepperControl,
  createSliderRow
} from './GearAutoMathAndWidgets.js';
export {
  cargoIsoFamily,
  isOogCapableCargo,
  isDeckOogCargo,
  isoSiblingPresets,
  shortIsoChipLabel,
  applyIsoCargoPresetFromEditor,
  toggleOogHasCargoFromEditor,
  applyOogFieldFromEditor,
  applyCargoDimFromEditor,
  bindGearCogMapCanvas
} from './CargoIsoAndOogActions.js';
export {
  renderCargoInspector,
  renderCargoInspectorBody
} from './CargoInspectorIsoAndCog.js';
export {
  appendCargoOogSection
} from './CargoInspectorOogSection.js';
export {
  appendSlingTypeAndDiaSection
} from './SlingInspectorTypeAndDia.js';
export {
  createAutoField,
  appendSlingSpecsAndSwlSection
} from './SlingInspectorSpecsAndSwl.js';
export {
  appendSlingTelemetryAndSyncSection,
  renderSlingInspector
} from './SlingInspectorFieldSync.js';
export {
  renderGenericGearFields,
  renderGearFields
} from './GenericGearAndFieldsRenderer.js';
export {
  commitTargetsFromInput,
  commitGearField,
  openGearEditor,
  closeGearEditor
} from './GearFieldCommitAndModal.js';
export {
  normalizeGearItem,
  collectMeshesForGearItem,
  worldPosForGearItem,
  worldToScreenPx
} from './GearMeshAndPosResolver.js';
export {
  ensureCtrlPickCircle,
  isTypingFocusTarget,
  clearCtrlHoverHighlight,
  setCtrlPickMode,
  ensureCtrlHoverRing,
  applyCtrlHoverHighlight,
  updateCtrlPickHover
} from './CtrlPickHighlightController.js';
export {
  refreshGearLive,
  updateGearSelectionRings,
  setGearSelection,
  applyGearSelection
} from './GearSelectionAndRings.js';
export {
  CTRL_MARQUEE_THRESH_PX,
  ensureMarqueeEl,
  updateMarqueeEl,
  collectGearItemsInScreenRect,
  finishMarqueeSelect
} from './GearMarqueeSelector.js';
export {
  freezeUnselectedSiblingSpecs,
  areAllActiveTierCablesSelected,
  pickBestGearAtScreenPoint,
  collectFullSpanGearInScreenRect
} from './GearFullSpanHitHelper.js';
export {
  pickGearHit,
  screenDistToWorld,
  screenDistToBox3,
  pickGearNearPointer
} from './GearRaycastPicker.js';
export {
  bindGearEditor,
  getInteractiveGizmos,
  hookDragNowMs,
  setHookDragCommand
} from './GearEditorBinderAndGizmos.js';
export {
  onPointerDown
} from './ViewportPointerDownHandler.js';
export {
  onPointerMove,
  finishPendingCtrlClick,
  onPointerUp
} from './ViewportPointerMoveUpHandler.js';
