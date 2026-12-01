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
