// @purpose: Điều phối viên Seamless Hybrid Handover cho ⚡ Vật lý 3D: giữ Kéo/Hạ bình thường êm tuyệt đối (normal_hoist, warm-sync Rapier3D sẵn trong RAM) và bàn giao 1:1 < 1mm tức thì sang Rapier3D 6-DOF (dynamic_event) khi đứt cáp/quá tải/gãy chi tiết/rơi tự do
import * as THREE from 'three';
import { loadRiggingMultibodyBridge } from '../core/physics-world/index.js';
import { TwoWayCableCoupler } from './TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from './DynamicRuptureHandler.js';
import { BreakableJointFracture } from './BreakableJointFracture.js';
import { registerLinksFromSimCables, syncLinksToSimCables } from './UnifiedCableSync.js';
import { detectDynamicEvent, captureExactPoseSnapshot } from './UnifiedHandoverController.js';

const _qCargoInv = new THREE.Quaternion(), _qOog = new THREE.Quaternion(), _qRel = new THREE.Quaternion();
const _vRel = new THREE.Vector3(), _vLocal = new THREE.Vector3();

export function installUnifiedPhysicsRuntime() {
  if (typeof window === 'undefined') return null;
  if (window.SafeLiftUnifiedPhysics) return window.SafeLiftUnifiedPhysics;

  let enabled = true, loading = false, mode = 'normal_hoist', eventReason = null;
  let bridge = null, warmBridge = null, coupler = null, rupture = null, fracture = null;
  let oogLocalCenter = null, lastSnapshot = null, toggleBtn = null;

  const getLang = () => window.SafeLift?.i18n?.getLang?.() || document.documentElement.lang || 'vi';

  const disposeActiveBridge = () => { bridge?.dispose?.(); bridge = null; coupler = null; rupture = null; fracture = null; oogLocalCenter = null; };

  const syncToggleLabel = () => {
    if (!toggleBtn) return;
    const vi = getLang() !== 'en';
    toggleBtn.classList.toggle('active', enabled);
    toggleBtn.disabled = false;
    toggleBtn.style.borderColor = enabled ? (mode === 'dynamic_event' ? '#ef4444' : '#f59e0b') : '';
    toggleBtn.textContent = vi ? '⚡ Vật lý 3D' : '⚡ Unified 3D';
    toggleBtn.title = vi
      ? 'Bật/tắt chế độ Seamless Hybrid 3D (Kéo/Hạ chuẩn xác + Rapier3D 6-DOF tức thì khi đứt cáp/va chạm/rơi)'
      : 'Toggle Seamless Hybrid 3D (precision hoisting + instant Rapier3D 6-DOF on rupture/fracture/free-fall)';
  };

  const ensureToggleBtn = () => {
    if (toggleBtn && toggleBtn.isConnected) return;
    const dmgBtn = document.getElementById('btn-toggle-structural-damage') || document.getElementById('btn-qt-cog');
    const host = dmgBtn?.parentElement;
    if (!host) return;
    toggleBtn = document.createElement('button');
    toggleBtn.id = 'btn-toggle-unified-physics';
    toggleBtn.type = 'button';
    toggleBtn.className = dmgBtn.className;
    toggleBtn.style.marginLeft = '2px';
    toggleBtn.style.flexShrink = '0';
    toggleBtn.addEventListener('click', () => { api.setEnabled(!enabled); });
    window.addEventListener('safelift:language-changed', syncToggleLabel);
    syncToggleLabel();
    host.append(toggleBtn);
  };

  async function warmUpBridge() {
    if (loading || warmBridge?.ready || !enabled) return;
    loading = true;
    try {
      const BridgeClass = await loadRiggingMultibodyBridge();
      const fresh = await new BridgeClass({ fixedDt: 1 / 60, substeps: 6 }).init();
      if (!enabled) { fresh.dispose(); return; }
      warmBridge = fresh;
    } catch (err) {
      console.error('❌ [UNIFIED_PHYSICS - warmUp]: Không nạp sẵn được Rapier3D WASM', err);
    } finally {
      loading = false;
    }
  }

  function populateBridgeFromExactPose(targetBridge, state, phy, activeCargoVisual, attachWorld) {
    const L = state.L || 6, W = state.W || 2.4, H = state.H || 2.4;
    const cPos = phy.cargoPos ? { x: phy.cargoPos.x, y: phy.cargoPos.y, z: phy.cargoPos.z } : { x: 0, y: H * 0.5 + 0.02, z: 0 };
    const cQuat = phy.cargoQuat ? { x: phy.cargoQuat.x, y: phy.cargoQuat.y, z: phy.cargoQuat.z, w: phy.cargoQuat.w } : { x: 0, y: 0, z: 0, w: 1 };
    const hPos = phy.hookPos ? { x: phy.hookPos.x, y: phy.hookPos.y, z: phy.hookPos.z } : { x: 0, y: H + 5.5, z: 0 };
    const hasBeam = Boolean(state.beamType && state.beamType !== 'none');
    const isFlatRack = state.cargoType === 'flatrack';
    const oogGroup = isFlatRack && state.oogHasCargo !== false ? activeCargoVisual?.getObjectByName?.('flatRackOogCargo') : null;
    const oogMeta = oogGroup?.userData?.oogMeta || null;
    const tareKg = isFlatRack ? Math.max(2500, (state.tareT || 4.8) * 1000) : Math.max(200, (state.weight || 20) * 1000);
    const oogMassKg = oogMeta ? Math.max(800, ((state.weight || 24) - (state.tareT || 4.8)) * 1000) : 0;

    let oogPayload = null;
    if (isFlatRack && oogMeta && oogMassKg > 0) {
      oogLocalCenter = { x: oogMeta.offsetX || 0, y: (oogMeta.cargoBottomY || 0.45) + (oogMeta.cH || 1.8) * 0.5, z: oogMeta.offsetZ || 0 };
      oogPayload = {
        massKg: oogMassKg, L: oogMeta.cL || L * 0.72, W: oogMeta.cW || W * 0.85, H: oogMeta.cH || 1.8,
        localCenter: oogLocalCenter, lashingBreakForceN: state.oogLashingMblN || oogMassKg * 9.81 * 0.42
      };
    }

    const b0 = Array.isArray(phy.beams) && phy.beams[0] ? phy.beams[0] : null;
    targetBridge.buildRiggingChain({
      hookPos: hPos,
      cargo: { shape: isFlatRack ? 'flatrack' : 'box', massKg: tareKg, L, W, H, pos: cPos, rotation: cQuat, cogLocal: { x: state.cogX || 0, y: state.cogY || 0, z: state.cogZ || 0 } },
      oogPayload,
      beam: hasBeam ? {
        type: state.beamType,
        L: b0?.half?.x ? Math.max(1.5, b0.half.x * 2) : Math.max(1.5, L * 0.9),
        W: b0?.half?.z ? Math.max(0.25, b0.half.z * 2) : (state.beamType === 'lifting_beam' ? W * 0.85 : 0.45),
        H: b0?.half?.y ? Math.max(0.25, b0.half.y * 2) : 0.45,
        massKg: Math.max(400, (state.beamMassT || 1.4) * 1000),
        pos: b0?.x ? { x: b0.x.x, y: b0.x.y, z: b0.x.z } : undefined,
        rotation: b0?.q ? { x: b0.q.x, y: b0.q.y, z: b0.q.z, w: b0.q.w } : undefined
      } : null,
      floorY: 0
    });

    coupler = new TwoWayCableCoupler(targetBridge);
    registerLinksFromSimCables({ bridge: targetBridge, coupler, state, phy, attachWorld, hasBeam, L, W, H });
    rupture = new DynamicRuptureHandler({ bridge: targetBridge, coupler });
    fracture = new BreakableJointFracture({ bridge: targetBridge });
    bridge = targetBridge;
  }

  const syncUiBreaks = (state, phy) => {
    if (!rupture) return;
    (state.gear?.uppers || []).forEach((u, i) => { if (u?.broken) rupture.queueManualCut(`upper_${i}`); });
    (state.gear?.legs || []).forEach((l, i) => { if (l?.broken) rupture.queueManualCut(`leg_${i}`); });
    (phy.cables || []).forEach((c) => {
      if (!c?.broken) return;
      if (c.role === 'upper' && c.index != null) rupture.queueManualCut(`upper_${c.index}`);
      if (c.role === 'leg' && c.index != null) rupture.queueManualCut(`leg_${c.index}`);
    });
  };

  const api = {
    get enabled() { return enabled; },
    get mode() { return mode; },
    isControlling() { return Boolean(enabled && mode === 'dynamic_event' && bridge?.ready); },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled) { disposeActiveBridge(); warmBridge?.dispose?.(); warmBridge = null; mode = 'normal_hoist'; eventReason = null; }
      else { warmUpBridge(); }
      syncToggleLabel();
    },
    ensureUI: ensureToggleBtn,
    cutCable(legIndex, role = 'leg') { rupture?.queueManualCut(`${role}_${legIndex}`); },
    reset() {
      disposeActiveBridge(); mode = 'normal_hoist'; eventReason = null; lastSnapshot = null;
      syncToggleLabel();
      if (enabled) warmUpBridge();
    },
    stepFrame({ state, phy, cargoRootGroup = null, spreaderRootGroup = null, activeCargoVisual = null, hwMeshes = [], attachWorld = null, frameDt = 1 / 60 } = {}) {
      ensureToggleBtn();
      if (!enabled || !state || !phy) return false;

      let justHandedOver = false;
      if (mode === 'normal_hoist') {
        const dmgSum = window.SafeLiftStructuralDamage?.getSummary?.() || null;
        const ev = detectDynamicEvent({ state, phy, structuralDamageSummary: dmgSum });
        if (!ev.triggered) {
          if (!warmBridge && !loading) warmUpBridge();
          lastSnapshot = captureExactPoseSnapshot({ state, phy, attachWorld });
          return false; // Precision crane hoist solver retains full control (0.0 deg tilt, locked cable angle!)
        }
        // Instant 0-frame handover into Rapier3D 6-DOF on real dynamic event!
        mode = 'dynamic_event'; eventReason = ev.reason; justHandedOver = true; syncToggleLabel();
        if (warmBridge?.ready) {
          const readyBridge = warmBridge; warmBridge = null;
          populateBridgeFromExactPose(readyBridge, state, phy, activeCargoVisual, attachWorld);
        } else if (!loading) { warmUpBridge(); return false; }
      }

      if (!bridge?.ready) {
        if (warmBridge?.ready) {
          const readyBridge = warmBridge; warmBridge = null; justHandedOver = true;
          populateBridgeFromExactPose(readyBridge, state, phy, activeCargoVisual, attachWorld);
        } else { if (!loading) warmUpBridge(); return false; }
      }

      phy.rigLive = true;
      syncUiBreaks(state, phy);
      rupture.flushQueuedCuts?.();
      if (justHandedOver) bridge.armUpwardClamp?.('cargo', 180, 0.03);
      if (!coupler.getAllLinks().some((l) => l.broken)) {
        const cargoOnFloor = bridge.backend.hasContactBetween('cargo', 'floor') || (phy.groundClearance || 0) <= 0.05;
        bridge.setBodyDamping('cargo', cargoOnFloor ? 0.35 : 0.04, cargoOnFloor ? 2.8 : 1.4);
        if (bridge.bodyIds.has('spreader_beam')) bridge.setBodyDamping('spreader_beam', 0.04, cargoOnFloor ? 4.2 : 2.8);
      }
      if (phy.hookTarget) bridge.setHoistTarget(phy.hookTarget, { maxStepM: 0.04 });
      bridge.stepFrame(frameDt);
      if (justHandedOver) bridge.clampUpwardVelocity?.('cargo', 0.02);
      const rInfo = rupture.stepFrame(frameDt);
      fracture.evaluateFrame({ cargoFloorImpactMps: rInfo.speedDrop });
      coupler.syncXpbdVisuals(frameDt, { collide: coupler.buildGravityDrapeCollider?.() || null });

      const cTf = bridge.getTransform('cargo');
      phy.cargoPos?.set(cTf.position.x, cTf.position.y, cTf.position.z);
      phy.cargoQuat?.set(cTf.quaternion.x, cTf.quaternion.y, cTf.quaternion.z, cTf.quaternion.w);
      phy.cargoVel?.set(cTf.linvel.x, cTf.linvel.y, cTf.linvel.z);
      phy.groundClearance = Math.max(0, cTf.position.y - (state.H || 2.4) * 0.5);
      if (cargoRootGroup) { cargoRootGroup.position.copy(phy.cargoPos); cargoRootGroup.quaternion.copy(phy.cargoQuat); }
      const hTf = bridge.getTransform('hook_block');
      phy.hookPos?.set(hTf.position.x, hTf.position.y, hTf.position.z);

      if (bridge.bodyIds.has('spreader_beam')) {
        const bTf = bridge.getTransform('spreader_beam');
        if (Array.isArray(phy.beams) && phy.beams[0]) {
          phy.beams[0].x?.set?.(bTf.position.x, bTf.position.y, bTf.position.z);
          phy.beams[0].q?.set?.(bTf.quaternion.x, bTf.quaternion.y, bTf.quaternion.z, bTf.quaternion.w);
          phy.beams[0].group?.position?.set(bTf.position.x, bTf.position.y, bTf.position.z);
          phy.beams[0].group?.quaternion?.set(bTf.quaternion.x, bTf.quaternion.y, bTf.quaternion.z, bTf.quaternion.w);
        } else if (spreaderRootGroup) {
          spreaderRootGroup.position.set(bTf.position.x, bTf.position.y, bTf.position.z);
          spreaderRootGroup.quaternion.set(bTf.quaternion.x, bTf.quaternion.y, bTf.quaternion.z, bTf.quaternion.w);
        }
      }

      if (bridge.bodyIds.has('oog_payload') && oogLocalCenter && activeCargoVisual) {
        const oogGroup = activeCargoVisual.getObjectByName('flatRackOogCargo');
        if (oogGroup) {
          const oTf = bridge.getTransform('oog_payload');
          _qCargoInv.copy(phy.cargoQuat).invert();
          _qOog.set(oTf.quaternion.x, oTf.quaternion.y, oTf.quaternion.z, oTf.quaternion.w);
          _qRel.copy(_qCargoInv).multiply(_qOog);
          _vRel.set(oTf.position.x - cTf.position.x, oTf.position.y - cTf.position.y, oTf.position.z - cTf.position.z).applyQuaternion(_qCargoInv);
          _vLocal.set(oogLocalCenter.x, oogLocalCenter.y, oogLocalCenter.z).applyQuaternion(_qRel);
          oogGroup.position.copy(_vRel).sub(_vLocal);
          oogGroup.quaternion.copy(_qRel);
        }
      }

      syncLinksToSimCables({ coupler, rupture, phy, hwMeshes, frameDt });
      return true;
    },
    getDiagnostics() {
      return {
        enabled, mode, eventReason, warmReady: Boolean(warmBridge?.ready),
        controlling: api.isControlling(), lastSnapshot,
        rupture: rupture?.getSummary?.() || null, fracture: fracture?.getSummary?.() || null
      };
    }
  };

  window.SafeLiftUnifiedPhysics = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { ensureToggleBtn(); warmUpBridge(); }, { once: true });
  else setTimeout(() => { ensureToggleBtn(); warmUpBridge(); }, 0);
  return api;
}
