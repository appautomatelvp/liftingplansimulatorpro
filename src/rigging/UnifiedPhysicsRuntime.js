// @purpose: Điều phối viên chế độ Unified Physics Mode (Rapier3D WASM + Two-Way XPBD + Breakable Joints), đồng bộ position/quaternion sang Three.js (Móc, Ma ní xoay theo lực, Spreader, Kiện, Mảnh vỡ) và nút công tắc bật/tắt 1 chạm
import * as THREE from 'three';
import { loadRiggingMultibodyBridge } from '../core/physics-world/index.js';
import { TwoWayCableCoupler } from './TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from './DynamicRuptureHandler.js';
import { BreakableJointFracture } from './BreakableJointFracture.js';

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _qTmp = new THREE.Quaternion();

export function installUnifiedPhysicsRuntime() {
  if (typeof window === 'undefined') return null;
  if (window.SafeLiftUnifiedPhysics) return window.SafeLiftUnifiedPhysics;

  let enabled = false;
  let loading = false;
  let bridge = null;
  let coupler = null;
  let rupture = null;
  let fracture = null;
  let syncSignature = '';
  let toggleBtn = null;

  const getLang = () => window.SafeLift?.i18n?.getLang?.() || document.documentElement.lang || 'vi';

  const disposeWorld = () => {
    bridge?.dispose?.();
    bridge = null; coupler = null; rupture = null; fracture = null; syncSignature = '';
  };

  const syncToggleLabel = () => {
    if (!toggleBtn) return;
    const vi = getLang() !== 'en';
    toggleBtn.classList.toggle('active', enabled);
    toggleBtn.disabled = loading;
    toggleBtn.textContent = loading ? '⏳ Rapier3D...' : `⚡ ${vi ? 'Vật lý Rapier3D' : 'Unified 3D'}`;
    toggleBtn.title = vi
      ? 'Bật/tắt chế độ Unified Physics Engine (Rapier3D WASM đa vật thể + Cáp XPBD 2 chiều + Khớp dễ gãy)'
      : 'Toggle Unified Physics Mode (Rapier3D WASM multibody + Two-Way XPBD + Breakable Joints)';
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
    toggleBtn.addEventListener('click', () => { api.setEnabled(!enabled); syncToggleLabel(); });
    window.addEventListener('safelift:language-changed', syncToggleLabel);
    syncToggleLabel();
    host.append(toggleBtn);
  };

  async function rebuildFromSimState(state, phy) {
    if (loading) return;
    loading = true;
    syncToggleLabel();
    try {
      const BridgeClass = await loadRiggingMultibodyBridge();
      disposeWorld();
      bridge = await new BridgeClass({ fixedDt: 1 / 60, substeps: 6 }).init();
      const cPos = phy.cargoPos ? { x: phy.cargoPos.x, y: phy.cargoPos.y, z: phy.cargoPos.z } : { x: 0, y: (state.H || 2.4) * 0.5 + 0.02, z: 0 };
      const hPos = phy.hookPos ? { x: phy.hookPos.x, y: phy.hookPos.y, z: phy.hookPos.z } : { x: 0, y: (state.H || 2.4) + 5.5, z: 0 };
      const hasBeam = state.beamType && state.beamType !== 'none';
      bridge.buildRiggingChain({
        hookPos: hPos,
        cargo: {
          massKg: Math.max(200, (state.weight || 20) * 1000),
          L: state.L || 6, W: state.W || 2.4, H: state.H || 2.4,
          pos: cPos,
          cogLocal: { x: state.cogX || 0, y: state.cogY || 0, z: state.cogZ || 0 }
        },
        beam: hasBeam ? { type: state.beamType, L: Math.max(1.5, (state.L || 6) * 0.9), W: 0.45, H: 0.45, massKg: 850 } : null,
        floorY: 0
      });

      coupler = new TwoWayCableCoupler(bridge);
      const lugs = Array.isArray(state.lugs) && state.lugs.length ? state.lugs : [
        { x: (state.L || 6) * 0.4, y: (state.H || 2.4) * 0.5, z: (state.W || 2.4) * 0.4 },
        { x: (state.L || 6) * 0.4, y: (state.H || 2.4) * 0.5, z: -(state.W || 2.4) * 0.4 },
        { x: -(state.L || 6) * 0.4, y: (state.H || 2.4) * 0.5, z: (state.W || 2.4) * 0.4 },
        { x: -(state.L || 6) * 0.4, y: (state.H || 2.4) * 0.5, z: -(state.W || 2.4) * 0.4 }
      ];
      const topBody = hasBeam ? 'spreader_beam' : 'hook_block';
      const legLen = Math.max(1.2, state.lowerSlingLength || state.slingLength || 4.0);
      const mblN = Math.max(150000, (state.wllPerLeg || 16) * 5 * 9810);

      if (hasBeam) {
        const upLen = Math.max(1.5, state.upperSlingLength || 4.5);
        const halfB = Math.max(0.8, (state.L || 6) * 0.42);
        coupler.registerCableLink({ id: 'upper_0', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: halfB, y: 0.22, z: 0 }, restLengthM: upLen, mblN: mblN * 2 });
        coupler.registerCableLink({ id: 'upper_1', bodyA: 'hook_block', localAnchorA: { x: 0, y: -0.25, z: 0 }, bodyB: 'spreader_beam', localAnchorB: { x: -halfB, y: 0.22, z: 0 }, restLengthM: upLen, mblN: mblN * 2 });
      }
      lugs.forEach((l, i) => {
        const topAnchor = hasBeam ? { x: l.x >= 0 ? Math.max(0.8, (state.L || 6) * 0.42) : -Math.max(0.8, (state.L || 6) * 0.42), y: -0.22, z: 0 } : { x: 0, y: -0.25, z: 0 };
        coupler.registerCableLink({
          id: `leg_${i}`, bodyA: topBody, localAnchorA: topAnchor,
          bodyB: 'cargo', localAnchorB: { x: l.x, y: l.y, z: l.z },
          restLengthM: legLen, material: state.slingType || 'wire', mblN
        });
      });

      rupture = new DynamicRuptureHandler({ bridge, coupler });
      fracture = new BreakableJointFracture({ bridge });
      const fragileParts = (window.SafeLiftStructuralDamage?.getParts?.() || []).map((meshRef) => ({
        spec: meshRef.userData?.structuralPart,
        localPos: { x: meshRef.position.x, y: meshRef.position.y, z: meshRef.position.z },
        meshRef
      })).filter((p) => p.spec?.mode === 'detach');
      if (fragileParts.length) fracture.attachFragileParts({ parentBodyId: 'cargo', parts: fragileParts });

      syncSignature = `${state.cargoType}|${state.beamType}|${state.weight}|${state.L}|${state.cogX}|${state.cogZ}`;
    } catch (err) {
      console.error('❌ [UNIFIED_PHYSICS - rebuild]: Không khởi tạo được Rapier3D WASM', err);
      enabled = false;
      disposeWorld();
    } finally {
      loading = false;
      syncToggleLabel();
    }
  }

  const api = {
    get enabled() { return enabled; },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled) disposeWorld();
      syncToggleLabel();
    },
    ensureUI: ensureToggleBtn,
    cutCable(legIndex) { rupture?.queueManualCut(`leg_${legIndex}`); },
    reset() { disposeWorld(); },
    stepFrame({ state, phy, hwMeshes = [], frameDt = 1 / 60 } = {}) {
      ensureToggleBtn();
      if (!enabled || !state || !phy) return false;
      const sig = `${state.cargoType}|${state.beamType}|${state.weight}|${state.L}|${state.cogX}|${state.cogZ}`;
      if (!bridge || sig !== syncSignature) {
        if (!loading) rebuildFromSimState(state, phy);
        return false;
      }

      if (phy.hookTarget) bridge.setHoistTarget(phy.hookTarget);
      bridge.stepFrame(frameDt);
      const rInfo = rupture.stepFrame(frameDt);
      fracture.evaluateFrame({ cargoFloorImpactMps: rInfo.speedDrop });
      coupler.syncXpbdVisuals(frameDt);

      // Sync Rapier3D transforms -> SafeLift3D Three.js visual state (Cargo, Hook, Beam, Shackles)
      const cTf = bridge.getTransform('cargo');
      if (phy.cargoPos) phy.cargoPos.set(cTf.position.x, cTf.position.y, cTf.position.z);
      if (phy.cargoQuat) phy.cargoQuat.set(cTf.quaternion.x, cTf.quaternion.y, cTf.quaternion.z, cTf.quaternion.w);
      if (phy.cargoVel) phy.cargoVel.set(cTf.linvel.x, cTf.linvel.y, cTf.linvel.z);
      phy.groundClearance = Math.max(0, cTf.position.y - (state.H || 2.4) * 0.5);

      const hTf = bridge.getTransform('hook_block');
      if (phy.hookPos) phy.hookPos.set(hTf.position.x, hTf.position.y, hTf.position.z);

      if (bridge.bodyIds.has('spreader_beam') && Array.isArray(phy.beams) && phy.beams[0]) {
        const bTf = bridge.getTransform('spreader_beam');
        phy.beams[0].x?.set?.(bTf.position.x, bTf.position.y, bTf.position.z);
        phy.beams[0].q?.set?.(bTf.quaternion.x, bTf.quaternion.y, bTf.quaternion.z, bTf.quaternion.w);
      }

      // Update live cable tensions and orient shackles along real cable force vectors
      const legs = coupler.getAllLinks().filter((l) => l.id.startsWith('leg_'));
      legs.forEach((l, i) => {
        if (Array.isArray(phy.legTensions)) phy.legTensions[i] = l.tensionT;
        if (Array.isArray(phy.legSlacks)) phy.legSlacks[i] = l.slack;
        const sh = hwMeshes[i];
        if (sh && !l.broken && !l.slack) {
          _dir.set(-l.dirAB.x, -l.dirAB.y, -l.dirAB.z).normalize();
          _qTmp.setFromUnitVectors(_up, _dir);
          sh.quaternion.copy(_qTmp);
        }
      });
      return true;
    },
    getDiagnostics() {
      return {
        enabled,
        ready: Boolean(bridge?.ready),
        rupture: rupture?.getSummary?.() || null,
        fracture: fracture?.getSummary?.() || null
      };
    }
  };

  window.SafeLiftUnifiedPhysics = api;
  return api;
}
