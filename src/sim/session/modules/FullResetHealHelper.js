// @purpose: Nối lành 100% mọi sợi cáp/xích đã cắt, tắt chế độ Cắt, khôi phục 100% đỉnh lưới móp dent_* & đà gỗ kê <0.0001m khi Reset
import { restoreAllDentedMeshes, clearFloorImpactDecals, healDirectionalImpactAndDunnage } from '../../../rigging/DynamicMeshDentingEngine.js';
/**
 * Completely heals all broken cables/chains, disarms cut mode, resets cargo & beam
 * orientations/velocities, and clears all Rapier3D / XPBD failure locks on Reset.
 * Returns `true` if at least one cable had been broken prior to reset (caller should rebuild meshes).
 */
export function healAllBrokenCablesAndResetFlags({
  state,
  phy,
  sling3DPool = null,
  activeCargoVisual = null,
  preservePositions = false
} = {}) {
  let hadBroken = false;

  if (state?.gear) {
    const healArr = (arr) => {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i]?.broken) {
          arr[i].broken = false;
          hadBroken = true;
        }
      }
    };
    healArr(state.gear.legs);
    healArr(state.gear.uppers);
    healArr(state.gear.hangers);
    healArr(state.gear.extraCables);
  }

  if (Array.isArray(phy?.cables)) {
    for (let i = 0; i < phy.cables.length; i++) {
      const c = phy.cables[i];
      if (!c) continue;
      if (c.broken || c.break) hadBroken = true;
      c.broken = false;
      c._failureProcessed = false;
      c.break = null;
      c._alarmZone = 1;
      c._isFlashing = false;
      c._angleDanger = false;
      c._unifiedWhipUpperPts = null;
      c._unifiedWhipLowerPts = null;
      c.xpbdNodes = null;
      c._liveA = null;
      c._liveB = null;
      c._liveL0 = null;
      c._morphArcM = null;
      c.tensionT = 0;
      c.slack = true;
    }
  }

  if (Array.isArray(sling3DPool)) {
    for (let i = 0; i < sling3DPool.length; i++) {
      const s = sling3DPool[i];
      if (!s) continue;
      s.ropeSim = null;
      s._cacheVer = 0;
      s._settledFrames = 0;
    }
  }

  // Disarm Cut Mode cleanly so subsequent clicks hoist/orbit normally
  if (state) {
    state.cutToolActive = false;
    state.cutMode = false;
    state.holdCableLength = false;
    state.heldCableL0 = null;
  }
  if (typeof document !== 'undefined') {
    const cutBtn = document.getElementById('btn-cut-tool');
    if (cutBtn) {
      cutBtn.classList?.remove?.('active', 'ring-2', 'ring-rose-400', 'bg-rose-700', '!bg-rose-700', '!bg-rose-600', '!text-white');
      cutBtn.setAttribute?.('aria-pressed', 'false');
    }
    const setDownBtn = document.getElementById('btn-reset-initial');
    if (setDownBtn) setDownBtn.classList?.remove?.('active');
    document.body?.classList?.remove('cut-mode', 'cut-tool-active');
    if (document.body?.style) document.body.style.cursor = '';
    const canvasBox = document.getElementById('canvas-container');
    if (canvasBox && canvasBox.style) canvasBox.style.cursor = '';
  }

  if (phy) {
    phy.freeFall = false;
    phy.beamFreeFall = false;
    phy.autoHoistActive = false;
    phy.hoistSpeed = 0;
    phy.slewRate = 0;
    phy._setDownActive = false;
    phy._setDownFullSlack = false;
    phy._trialLiftActive = false;
    phy._autoTargetClearanceM = 0;
    phy._nhomFreezeSpreader = false;
    phy._unifiedCargoOnFloor = false;
    phy._v80SupportY = undefined;
    phy.rigLive = false;
    phy.damagePct = 0;
    phy.shock = 1;
    phy.shockFrames = 0;
    phy.breakHold = [0, 0, 0, 0, 0, 0, 0, 0];
    phy.upperBreakHold = [0, 0, 0, 0, 0, 0, 0, 0];
    phy.hangerBreakHold = [0, 0, 0, 0];
    phy.legSlacks = [true, true, true, true, true, true, true, true];
    phy.legTensions = [0, 0, 0, 0, 0, 0, 0, 0];
    phy.upperTensions = [0, 0, 0, 0, 0, 0, 0, 0];

    if (!preservePositions && phy.cargoPos) { phy.cargoPos.x = 0; phy.cargoPos.z = 0; }
    if (phy.cargoQuat?.identity) phy.cargoQuat.identity();
    if (phy.cargoVel?.set) phy.cargoVel.set(0, 0, 0);
    if (phy.cargoOmega?.set) phy.cargoOmega.set(0, 0, 0);
    if (phy.hookVel?.set) phy.hookVel.set(0, 0, 0);
    if (Array.isArray(phy.beams)) {
      phy.beams.forEach((b) => {
        if (!b) return;
        if (b.v?.set) b.v.set(0, 0, 0);
        if (b.w?.set) b.w.set(0, 0, 0);
        if (b.q?.identity) b.q.identity();
        if (!preservePositions && b.x) { b.x.x = 0; b.x.z = 0; }
        if (b.group?.quaternion?.identity) b.group.quaternion.identity();
      });
    }
  }

  if (typeof window !== 'undefined') {
    if (window.SafeLiftStructuralDamage && activeCargoVisual) {
      window.SafeLiftStructuralDamage.reset(activeCargoVisual);
    }
    if (window.RIG?.syncOogBrokenStrapsVisual && activeCargoVisual) {
      window.RIG.syncOogBrokenStrapsVisual(activeCargoVisual, false);
    }
    if (window.SafeLiftUnifiedPhysics) {
      window.SafeLiftUnifiedPhysics.reset();
    }
    if (window.__SAFELIFT_TRANSPORT_PHYSICS__) {
      window.__SAFELIFT_TRANSPORT_PHYSICS__.reset(window.sceneRenderer?.scene || null);
    }
    const fleetGrp = window.sceneRenderer?.scene?.getObjectByName?.('SafeLiftTransportFleetGroup');
    if (fleetGrp?.userData?.tipperRigs) {
      if (state) { state.transportTipperAngleDeg = 0; state._tipperCargoPose = null; }
      Object.values(fleetGrp.userData.tipperRigs).forEach((tr) => tr?.setAngleDeg?.(0));
    }
    if (fleetGrp?.userData?.suspensionRigs) {
      Object.values(fleetGrp.userData.suspensionRigs).forEach((sr) => sr?.reset?.(0));
    }
    if (activeCargoVisual) restoreAllDentedMeshes(activeCargoVisual);
    if (window.sceneRenderer?.scene) {
      healDirectionalImpactAndDunnage({ scene: window.sceneRenderer.scene, cargoRootGroup: activeCargoVisual });
      clearFloorImpactDecals(window.sceneRenderer.scene);
    }
    window.SafeLiftDestructionFx?.reset?.(window.sceneRenderer?.scene?.getObjectByName?.('Cargo_Payload_Root') || activeCargoVisual);
    window.__SAFELIFT_FAILURE_LAB__?.cancelPending?.();
  }

  return hadBroken;
}
