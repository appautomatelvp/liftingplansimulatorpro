// @purpose: Điều phối viên Single Source of Truth cho Unified Physics Mode (Rapier3D WASM + Two-Way XPBD + Breakable Joints), bật mặc định trên trình duyệt kèm nút công tắc rõ ràng ⚡ Unified 3D cạnh 💥 Va chạm
import * as THREE from 'three';
import { loadRiggingMultibodyBridge } from '../core/physics-world/index.js';
import { TwoWayCableCoupler } from './TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from './DynamicRuptureHandler.js';
import { BreakableJointFracture } from './BreakableJointFracture.js';

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _qTmp = new THREE.Quaternion();
const _qCargoInv = new THREE.Quaternion();
const _qOog = new THREE.Quaternion();
const _qRel = new THREE.Quaternion();
const _vRel = new THREE.Vector3();
const _vLocal = new THREE.Vector3();

export function installUnifiedPhysicsRuntime() {
  if (typeof window === 'undefined') return null;
  if (window.SafeLiftUnifiedPhysics) return window.SafeLiftUnifiedPhysics;

  let enabled = true;
  let loading = false;
  let bridge = null;
  let coupler = null;
  let rupture = null;
  let fracture = null;
  let syncSignature = '';
  let oogLocalCenter = null;
  let toggleBtn = null;

  const getLang = () => window.SafeLift?.i18n?.getLang?.() || document.documentElement.lang || 'vi';
  const disposeWorld = () => {
    bridge?.dispose?.();
    bridge = null; coupler = null; rupture = null; fracture = null;
    syncSignature = ''; oogLocalCenter = null;
  };

  const syncToggleLabel = () => {
    if (!toggleBtn) return;
    const vi = getLang() !== 'en';
    toggleBtn.classList.toggle('active', enabled);
    toggleBtn.disabled = loading;
    toggleBtn.style.borderColor = enabled ? '#f59e0b' : '';
    toggleBtn.textContent = loading ? '⏳ Rapier3D...' : (vi ? '⚡ Vật lý 3D' : '⚡ Unified 3D');
    toggleBtn.title = vi
      ? 'Bật/tắt chế độ Unified Physics Engine (Rapier3D WASM va chạm rắn toàn phần + Trọng lực tuyệt đối)'
      : 'Toggle Unified Physics Mode (Rapier3D WASM full solid collision + strict gravity)';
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

  async function rebuildFromSimState(state, phy, activeCargoVisual) {
    if (loading) return;
    loading = true;
    syncToggleLabel();
    try {
      const BridgeClass = await loadRiggingMultibodyBridge();
      disposeWorld();
      bridge = await new BridgeClass({ fixedDt: 1 / 60, substeps: 6 }).init();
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
      bridge.buildRiggingChain({
        hookPos: hPos,
        cargo: {
          shape: isFlatRack ? 'flatrack' : 'box', massKg: tareKg, L, W, H,
          pos: cPos, rotation: cQuat,
          cogLocal: { x: state.cogX || 0, y: state.cogY || 0, z: state.cogZ || 0 }
        },
        oogPayload,
        beam: hasBeam ? {
          type: state.beamType, L: Math.max(1.5, L * 0.9), W: state.beamType === 'lifting_beam' ? W * 0.85 : 0.45, H: 0.45,
          massKg: Math.max(400, (state.beamMassT || 1.4) * 1000),
          pos: b0?.x ? { x: b0.x.x, y: b0.x.y, z: b0.x.z } : undefined
        } : null,
        floorY: 0
      });

      coupler = new TwoWayCableCoupler(bridge);
      const lugs = Array.isArray(state.lugs) && state.lugs.length ? state.lugs : [
        { x: L * 0.42, y: H * 0.5, z: W * 0.42 }, { x: L * 0.42, y: H * 0.5, z: -W * 0.42 },
        { x: -L * 0.42, y: H * 0.5, z: W * 0.42 }, { x: -L * 0.42, y: H * 0.5, z: -W * 0.42 }
      ];
      const topBody = hasBeam ? 'spreader_beam' : 'hook_block';
      const legLen = Math.max(1.2, state.lowerSlingLength || state.slingLength || 4.0);
      const mblN = Math.max(150000, (state.wllPerLeg || 16) * 5 * 9810);
      const halfB = Math.max(0.8, L * 0.42);
      if (hasBeam) {
        const upLen = Math.max(1.5, state.upperSlingLength || 4.5);
        coupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: halfB, y: 0.22, z: 0 }, restLengthM: upLen, mblN: mblN * 2 });
        coupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -halfB, y: 0.22, z: 0 }, restLengthM: upLen, mblN: mblN * 2 });
      }
      lugs.forEach((l, i) => {
        const topAnchor = hasBeam ? { x: l.x >= 0 ? halfB : -halfB, y: -0.22, z: 0 } : { x: 0, y: -0.25, z: 0 };
        coupler.registerCableLink({
          id: `leg_${i}`, bodyA: topBody, localAnchorA: topAnchor,
          bodyB: 'cargo', localAnchorB: { x: l.x, y: l.y, z: l.z },
          restLengthM: legLen, material: state.slingType || 'wire', mblN
        });
      });

      rupture = new DynamicRuptureHandler({ bridge, coupler });
      fracture = new BreakableJointFracture({ bridge });
      syncSignature = `${state.cargoType}|${state.beamType}|${state.weight}|${L}|${state.cogX}|${state.cogZ}|${Boolean(oogPayload)}`;
    } catch (err) {
      console.error('❌ [UNIFIED_PHYSICS - rebuild]: Không khởi tạo được Rapier3D WASM', err);
      enabled = false;
      disposeWorld();
    } finally {
      loading = false;
      syncToggleLabel();
    }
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
    isControlling() { return Boolean(enabled && bridge?.ready); },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled) disposeWorld();
      syncToggleLabel();
    },
    ensureUI: ensureToggleBtn,
    cutCable(legIndex, role = 'leg') { rupture?.queueManualCut(`${role}_${legIndex}`); },
    reset() { disposeWorld(); },
    stepFrame({ state, phy, cargoRootGroup = null, spreaderRootGroup = null, activeCargoVisual = null, hwMeshes = [], frameDt = 1 / 60 } = {}) {
      ensureToggleBtn();
      if (!enabled || !state || !phy) return false;
      const hasOog = Boolean(state.cargoType === 'flatrack' && state.oogHasCargo !== false && activeCargoVisual?.getObjectByName?.('flatRackOogCargo')?.userData?.oogMeta);
      const sig = `${state.cargoType}|${state.beamType}|${state.weight}|${state.L || 6}|${state.cogX}|${state.cogZ}|${hasOog}`;
      if (!bridge || sig !== syncSignature) {
        if (!loading) rebuildFromSimState(state, phy, activeCargoVisual);
        return false;
      }

      syncUiBreaks(state, phy);
      const anyBroken = coupler.getAllLinks().some((l) => l.broken);
      if (!anyBroken) {
        const hasTautLeg = coupler.getActiveLinks().some((l) => l.id.startsWith('leg_') && !l.slack);
        bridge.setBodyDamping('cargo', hasTautLeg ? 0.85 : 0.3, hasTautLeg ? 1.25 : 0.45);
        if (bridge.bodyIds.has('spreader_beam')) {
          const hasTautUpper = coupler.getActiveLinks().some((l) => l.id.startsWith('upper_') && !l.slack);
          bridge.setBodyDamping('spreader_beam', hasTautUpper ? 2.4 : 0.35, hasTautUpper ? 3.2 : 0.55);
        }
      }
      if (phy.hookTarget) bridge.setHoistTarget(phy.hookTarget, { maxStepM: 0.04 });
      bridge.stepFrame(frameDt);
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

      coupler.getAllLinks().forEach((l) => {
        const isLeg = l.id.startsWith('leg_');
        const idx = Number(l.id.split('_')[1] || 0);
        if (isLeg) {
          if (Array.isArray(phy.legTensions)) phy.legTensions[idx] = l.tensionT;
          if (Array.isArray(phy.legSlacks)) phy.legSlacks[idx] = l.slack;
          const sh = hwMeshes[idx];
          if (sh && !l.broken && !l.slack) {
            _dir.set(-l.dirAB.x, -l.dirAB.y, -l.dirAB.z).normalize();
            sh.quaternion.copy(_qTmp.setFromUnitVectors(_up, _dir));
          }
        }
        const simCable = (phy.cables || []).find((c) => c.role === (isLeg ? 'leg' : 'upper') && c.index === idx);
        if (simCable) {
          simCable.tensionT = l.tensionT;
          simCable.slack = l.slack;
          if (Array.isArray(l.worldPts) && l.worldPts.length >= 2) simCable.xpbdNodes = l.worldPts;
        }
      });
      return true;
    },
    getDiagnostics() {
      return { enabled, controlling: Boolean(enabled && bridge?.ready), rupture: rupture?.getSummary?.() || null, fracture: fracture?.getSummary?.() || null };
    }
  };

  window.SafeLiftUnifiedPhysics = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureToggleBtn, { once: true });
  else setTimeout(ensureToggleBtn, 0);
  return api;
}
