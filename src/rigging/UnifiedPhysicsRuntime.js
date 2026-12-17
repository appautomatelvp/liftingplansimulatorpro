// @purpose: Điều phối viên Seamless Hybrid Handover cho ⚡ Vật lý 3D: giữ Kéo/Hạ bình thường êm tuyệt đối (normal_hoist, warm-sync Rapier3D sẵn trong RAM) và bàn giao 1:1 < 1mm tức thì sang Rapier3D 6-DOF (dynamic_event) khi đứt cáp/quá tải/gãy chi tiết/rơi tự do
import * as THREE from 'three';
import { loadRiggingMultibodyBridge } from '../core/physics-world/index.js';
import { TwoWayCableCoupler } from './TwoWayCableCoupler.js';
import { DynamicRuptureHandler } from './DynamicRuptureHandler.js';
import { BreakableJointFracture } from './BreakableJointFracture.js';
import { registerLinksFromSimCables, syncLinksToSimCables, syncShacklesToLiveAnchors } from './UnifiedCableSync.js';
import { detectDynamicEvent, captureExactPoseSnapshot } from './UnifiedHandoverController.js';
import { extractOogAndFlatRackConfig, extractBeamSpecsFromSim, syncOogVisualFromBridge, syncBeamsVisualFromBridge, evaluateOogLashingCoulombBreak, mountSafeOogLashingJoint } from './UnifiedOogAndBeamSync.js';
import { isStsSpreaderBeam, isStsDirectMode, adjustStsNonPenetratingPose, registerStsLinksAndTwistlocks, enforceStsRoofContainment } from './StsUnifiedPhysicsAdapter.js';
import { isStsOhfActive } from '../core/OhfSpecs.js';
import { extractDunnageCollidersForRapier, applyWindForceToRapierCargo, buildLiveCablesForStructuralDamage, syncDynamicFrictionForRapier } from './UnifiedEnvironmentSync.js';
import { handleCargoImpactV4 } from './DynamicMeshDentingEngine.js';
import { computeRotatedBoxClearance, computeTiltDegFromQuat } from './RuptureTelemetryCalculator.js';
import { projectRapierRopeOverstretch } from './InextensibleCableGuard.js';
import { applyTrueCogGravityTorque } from './CableSurfaceWrapSolver.js';
import { stepCylindricalSlopeRolling, evaluateDunnageContactAndCrush, sampleSlopedPadSurfaceY } from './CargoShapeColliderFactory.js';
import { computeKineticImpactDamagePct, syncOogBrokenStrapsVisual, createImpactParticleBurstFX } from './ImpactDestructionFX.js';
import { enforceCraneCargoCollisionGuard } from './CraneTippingAndCollision.js';
import { createTransportMultibodyController } from './TransportMultibodyPhysics.js';
import { syncSeatedCargoVisualWithLiveSuspension } from './TrailerLiveSupportSync.js';
import { syncUniversalSolidColliders } from './UniversalSolidColliderSync.js';
import { getProjectCargoContract } from '../core/PhysicsContractSchema.js';
import { configureIndustrialRigidContactSolver } from '../core/ProductionColliderBuilder.js';
import { createUniversalSocketAndLockGraph, buildIsoContainerCornerSockets, buildTwistlockBaySockets } from '../core/UniversalSocketAndLockGraph.js';
import { ensureAsymmetricBeamSubstepHook } from './AsymmetricBeamCutTorqueSync.js';

export function shouldWarmUpRapierNow(state, phy) {
  if (!state || !phy) return false;
  return Boolean(!state.poseLock || state.autonomousSandboxMode || Math.abs(phy.hoistSpeed || 0) > 1e-4 || phy.autoHoistActive || phy._trialLiftActive || phy._setDownActive || phy.rigLive || state.cutMode || (phy.groundClearance || 0) > 0.08 || (Array.isArray(phy.cables) && phy.cables.some((c) => c && c.broken)));
}

export function installUnifiedPhysicsRuntime() {
  if (typeof window === 'undefined') return null;
  if (window.SafeLiftUnifiedPhysics) return window.SafeLiftUnifiedPhysics;

  let enabled = true, loading = false, mode = 'normal_hoist', eventReason = null, activeScenarioKey = null;
  let bridge = null, warmBridge = null, coupler = null, rupture = null, fracture = null, impactFx = null, activeAntiSway = true;
  let oogVisualCenter = null, lastSnapshot = null;
  const transportPhy = createTransportMultibodyController(window);
  const socketGraph = createUniversalSocketAndLockGraph();

  const getScenarioKey = (s, p) => {
    const q = (v) => Math.round((Number(v) || 0) * 100);
    return `${s?.beamType || 'none'}|${s?.cargoType || 'box'}|${q(s?.L)}x${q(s?.W)}x${q(s?.H)}|${q(s?.weight)}|${s?.demoActive ? 'demoCog' : `${q(s?.cogX)},${q(s?.cogY)},${q(s?.cogZ)}`}|${s?.oogHasCargo !== false ? 1 : 0}:${q(s?.oogCargoL)}x${q(s?.oogCargoW)}x${q(s?.oogCargoH)}|${s?.stsAttachMode || 'direct'}|${s?.stsSizeFt || 40}|${s?.stsTwinLift ? 1 : 0}|${q(s?.gear?.beam?.lengthM || s?.beamL)}|${(p?.beams || []).length}|${Math.round((s?.groundSlopeDeg || 0) * 10)}`;
  };
  const disposeActiveBridge = () => { socketGraph.reset(bridge); transportPhy?.reset?.(); bridge?.dispose?.(); bridge = null; coupler = null; rupture = null; fracture = null; oogVisualCenter = null; activeScenarioKey = null; };
  const ensureToggleBtn = () => { const s = typeof document !== 'undefined' ? document.getElementById('btn-toggle-unified-physics') : null; if (s?.parentElement) s.parentElement.removeChild(s); };
  const syncToggleLabel = () => {};

  async function warmUpBridge() {
    if (loading || warmBridge?.ready || !enabled) return;
    loading = true;
    try {
      const BridgeClass = await loadRiggingMultibodyBridge();
      const fresh = await new BridgeClass({ fixedDt: 1 / 60, substeps: 8 }).init();
      configureIndustrialRigidContactSolver(fresh);
      if (!enabled) { fresh.dispose(); return; }
      warmBridge = fresh;
    } catch (err) { console.error('❌ [UNIFIED_PHYSICS - warmUp]: Không nạp sẵn được Rapier3D WASM', err); } finally { loading = false; }
  }

  function populateBridgeFromExactPose(targetBridge, state, phy, activeCargoVisual, attachWorld, dunnageGroup = null) {
    const projC = !state.isoCode ? getProjectCargoContract(state.cargoType) : null;
    const L = state.L || projC?.dims.L || 6;
    const W = state.W || projC?.dims.W || 2.4;
    const H = state.H || projC?.dims.H || 2.4;
    const cPos = phy.cargoPos ? { x: phy.cargoPos.x, y: phy.cargoPos.y, z: phy.cargoPos.z } : { x: 0, y: H * 0.5 + 0.02, z: 0 };
    const cQuat = phy.cargoQuat ? { x: phy.cargoQuat.x, y: phy.cargoQuat.y, z: phy.cargoQuat.z, w: phy.cargoQuat.w } : { x: 0, y: 0, z: 0, w: 1 };
    const hPos = phy.hookPos ? { x: phy.hookPos.x, y: phy.hookPos.y, z: phy.hookPos.z } : { x: 0, y: H + 5.5, z: 0 };
    const fr = extractOogAndFlatRackConfig({ state, phy, activeCargoVisual, L, W, H });
    const beamSpecs = extractBeamSpecsFromSim({ state, phy, L, W });
    if (isStsSpreaderBeam(state) && beamSpecs[0]) beamSpecs[0] = adjustStsNonPenetratingPose({ beamSpec: beamSpecs[0], cargoPos: cPos, cargoH: H, L, W, directMode: isStsDirectMode(state), ohfMode: isStsOhfActive(state) });
    oogVisualCenter = fr.oogVisualCenter;
    const dunnageSpecs = extractDunnageCollidersForRapier(dunnageGroup, state);

      targetBridge.buildRiggingChain({
        hookPos: hPos,
        cargo: { shape: fr.isFlatRack ? 'flatrack' : 'box', cargoType: state.cargoType, massKg: fr.tareKg, L, W, H, pos: cPos, rotation: cQuat, deckThickness: fr.deckThickness, wallThickness: fr.wallThickness, deckTopLocalY: fr.deckTopLocalY, cogLocal: { x: state.cogX || 0, y: state.cogY || 0, z: state.cogZ || 0 } },
        oogPayload: fr.oogPayload ? { ...fr.oogPayload, lashSecured: false } : null, beam: beamSpecs.length === 1 ? beamSpecs[0] : null, beams: beamSpecs.length > 1 ? beamSpecs : null, dunnage: dunnageSpecs, skipHookCollider: isStsSpreaderBeam(state), floorY: 0
      });
      mountSafeOogLashingJoint(targetBridge, fr.oogPayload, { deckTopLocalY: fr.deckTopLocalY });

    coupler = new TwoWayCableCoupler(targetBridge);
    if (isStsSpreaderBeam(state)) registerStsLinksAndTwistlocks({ bridge: targetBridge, coupler, state, phy, L, W, H });
    else registerLinksFromSimCables({ bridge: targetBridge, coupler, state, phy, attachWorld, hasBeam: beamSpecs.length > 0, L, W, H });
    rupture = new DynamicRuptureHandler({ bridge: targetBridge, coupler });
    fracture = new BreakableJointFracture({ bridge: targetBridge });
    transportPhy?.mountIntoBridge(targetBridge, state);
    socketGraph.reset(targetBridge);
    socketGraph.registerBodySockets('cargo', buildIsoContainerCornerSockets('cargo', { L, W, H }));
    if (targetBridge.bodyIds.has('spreader_beam')) socketGraph.registerBodySockets('spreader_beam', buildTwistlockBaySockets('spreader_beam', { spanX: Math.max(4, L - 0.205), y: -0.34, locked: state.stsTwistlocksLocked !== false, bayTag: 'sts' }));
    targetBridge.setActiveAntiSway?.(activeAntiSway);
    if (state.autonomousSandboxMode) targetBridge.setHoistAccelLimit?.(2.6);
    bridge = targetBridge;
    activeScenarioKey = getScenarioKey(state, phy);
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
      syncToggleLabel();
    },
    ensureUI: ensureToggleBtn,
    cutCable(legIndex, role = 'leg') { rupture?.queueManualCut(`${role}_${legIndex}`); },
    setActiveAntiSway(on) { activeAntiSway = Boolean(on); bridge?.setActiveAntiSway?.(activeAntiSway); return activeAntiSway; },
    isActiveAntiSway: () => activeAntiSway,
    getSocketGraph: () => socketGraph,
    getBridge: () => bridge,
    applyTaglineImpulse(imp, pt) { if (bridge?.ready && imp) bridge.backend.applyImpulseAtPoint('cargo', { x: imp.fx || 0, y: imp.fy || 0, z: imp.fz || 0 }, pt); },
    syncSecondaryHook(pos) { if (bridge?.ready && pos) { bridge.createSecondaryHookBody(pos); bridge.backend.setKinematicPosition?.('hook_block_2', pos); } },
    reset() { disposeActiveBridge(); mode = 'normal_hoist'; eventReason = null; lastSnapshot = null; impactFx?.reset?.(); syncToggleLabel(); if (enabled && !warmBridge && !loading) warmUpBridge(); },
    stepFrame({ state, phy, cargoRootGroup = null, spreaderRootGroup = null, activeCargoVisual = null, dunnageGroup = null, hwMeshes = [], jointLinks = [], attachWorld = null, frameDt = 1 / 60 } = {}) {
      ensureToggleBtn();
      if (!enabled || !state || !phy) return false;
      if (mode === 'dynamic_event' && activeScenarioKey && getScenarioKey(state, phy) !== activeScenarioKey) {
        api.reset();
        return false;
      }

      let justHandedOver = false;
      if (mode === 'normal_hoist') {
        const dmgSum = window.SafeLiftStructuralDamage?.getSummary?.() || null;
        const ev = detectDynamicEvent({ state, phy, structuralDamageSummary: dmgSum });
        if (!ev.triggered) {
          if (!warmBridge && !loading && shouldWarmUpRapierNow(state, phy)) warmUpBridge();
          if (cargoRootGroup && phy.cargoPos) { cargoRootGroup.position.copy(phy.cargoPos); if (phy.cargoQuat) cargoRootGroup.quaternion.copy(phy.cargoQuat); }
          lastSnapshot = captureExactPoseSnapshot({ state, phy, attachWorld });
          return false; // Precision crane hoist solver retains full control (0.0 deg tilt, locked cable angle!)
        }
        // Instant 0-frame handover into Rapier3D 6-DOF on real dynamic event!
        mode = 'dynamic_event'; eventReason = ev.reason; justHandedOver = true; syncToggleLabel();
        if (warmBridge?.ready) {
          const readyBridge = warmBridge; warmBridge = null;
          populateBridgeFromExactPose(readyBridge, state, phy, activeCargoVisual, attachWorld, dunnageGroup);
        } else if (!loading) { warmUpBridge(); return false; }
      }

      if (!bridge?.ready) {
        if (warmBridge?.ready) {
          const readyBridge = warmBridge; warmBridge = null; justHandedOver = true;
          populateBridgeFromExactPose(readyBridge, state, phy, activeCargoVisual, attachWorld, dunnageGroup);
        } else { if (!loading) warmUpBridge(); return false; }
      }

      phy.rigLive = true;
      syncUiBreaks(state, phy);
      rupture.flushQueuedCuts?.();
      if (justHandedOver) bridge.armUpwardClamp?.('cargo', 180, 0.03);
      if (!coupler.getAllLinks().some((l) => l.broken)) {
        const cargoOnFloor = bridge.backend.hasContactBetween('cargo', 'floor') || (phy.groundClearance || 0) <= 0.05;
        bridge.setBodyDamping('cargo', cargoOnFloor ? 0.35 : 0.04, cargoOnFloor ? 2.8 : 1.4);
        (bridge.beamBodyIds || []).forEach((bId) => bridge.setBodyDamping(bId, 0.04, cargoOnFloor ? 4.2 : 2.8));
      } else ensureAsymmetricBeamSubstepHook({ bridge, coupler, state, phy });
      if (phy.hookTarget) bridge.setHoistTarget(phy.hookTarget, { maxStepM: 0.04 });
      syncDynamicFrictionForRapier({ bridge, phy, state });
      applyWindForceToRapierCargo({ bridge, phy, state, frameDt });
      if (state.demoActive) applyTrueCogGravityTorque({ bridge, state, phy, dt: frameDt });
      bridge.stepFrame(frameDt);
      projectRapierRopeOverstretch({ bridge, coupler });
      if (state.autonomousSandboxMode) socketGraph.step({ bridge });
      transportPhy?.stepAndSync({ bridge, state, phy, scene: window.sceneRenderer?.scene, dt: frameDt });
      if (justHandedOver) bridge.clampUpwardVelocity?.('cargo', 0.02);
      const uSync = syncUniversalSolidColliders({ bridge, state, phy, scene: window.sceneRenderer?.scene });
      enforceCraneCargoCollisionGuard({ bridge, craneDynamicParts: window._craneDynamicParts, state, phy, impactFx });
      const rInfo = rupture.stepFrame(frameDt);
      const impactMps = rInfo.speedDrop || 0;
      stepCylindricalSlopeRolling({ bridge, coupler, state, phy, dunnageGroup, dt: frameDt });
      evaluateDunnageContactAndCrush({ bridge, state, phy, dunnageGroup, impactMps });
      fracture.evaluateFrame({ cargoFloorImpactMps: impactMps, contactImpacts: uSync.contactImpacts });
      coupler.syncXpbdVisuals(frameDt, { skipBroken: true, collide: coupler.buildGravityDrapeCollider?.(state) || null });

      const cTf = bridge.getTransform('cargo');
      if (cTf && Number.isFinite(cTf.position.x) && Number.isFinite(cTf.position.y) && Number.isFinite(cTf.position.z)) {
        phy.cargoPos?.set(cTf.position.x, cTf.position.y, cTf.position.z);
        phy.cargoQuat?.set(cTf.quaternion.x, cTf.quaternion.y, cTf.quaternion.z, cTf.quaternion.w);
        phy.cargoVel?.set(cTf.linvel.x, cTf.linvel.y, cTf.linvel.z);
      }
      const padFloorY = sampleSlopedPadSurfaceY(cTf.position.x, cTf.position.z, dunnageGroup, state);
      phy.groundClearance = computeRotatedBoxClearance({ pos: cTf.position, quat: cTf.quaternion, L: state.L || 6, W: state.W || 2.4, H: state.H || 2.4, floorY: padFloorY });
      phy.tiltDeg = computeTiltDegFromQuat(cTf.quaternion);
      phy._unifiedCargoOnFloor = Boolean(bridge.backend.hasContactBetween('cargo', 'floor') || phy.groundClearance <= 0.03);
      evaluateOogLashingCoulombBreak({ bridge, phy, state, cargoTiltDeg: phy.tiltDeg, floorImpactMps: impactMps });
      if (phy.oogState?.strapsBroken) syncOogBrokenStrapsVisual(activeCargoVisual, true);
      if (window.SafeLiftStructuralDamage?.stepFrame) {
        phy._structuralDmgUnifiedHandled = true;
        window.SafeLiftStructuralDamage.stepFrame({ cables: buildLiveCablesForStructuralDamage({ phy, attachWorld }), cargoVelY: -impactMps, cargoMassT: (bridge.bodyMeta.get('cargo')?.massKg || 10000) / 1000, floorY: padFloorY });
      }
      const dmgSumNow = window.SafeLiftStructuralDamage?.getSummary?.() || null;
      const kinDmg = computeKineticImpactDamagePct({
        massKg: bridge.bodyMeta.get('cargo')?.massKg || (state.weight || 10) * 1000,
        impactSpeedMps: impactMps, brokenPartsCount: dmgSumNow?.brokenCount || 0,
        crushedPartsCount: dmgSumNow?.crushedCount || 0, dunnageCrushed: Boolean(phy.dunnageCrushed), strapsBroken: Boolean(phy.oogState?.strapsBroken)
      });
      if (kinDmg > (phy.damagePct || 0)) phy.damagePct = kinDmg;
      if ((impactMps >= 0.45 || uSync.maxCrushForceN >= 35000) && window.sceneRenderer?.scene && (phy._unifiedCargoOnFloor || phy.groundClearance <= 0.10 || uSync.maxCrushForceN >= 35000)) {
        const cMass = bridge.bodyMeta.get('cargo')?.massKg || (state.weight || 10) * 1000;
        handleCargoImpactV4({ scene: window.sceneRenderer.scene, cargoRootGroup, impactPos: cTf.position, closingSpeedMps: impactMps, massKg: cMass });
        window.SafeLiftDestructionFx?.evaluateCargoImpact?.({ scene: window.sceneRenderer.scene, cargoRootGroup, activeCargoVisual, state, phy, impactPos: cTf.position, impactSpeedMps: impactMps, massKg: cMass, floorY: padFloorY, contactImpacts: uSync.contactImpacts, maxCrushForceN: uSync.maxCrushForceN });
        if (impactMps > 1.4) {
          if (!impactFx) impactFx = createImpactParticleBurstFX(window.sceneRenderer.scene);
          impactFx.triggerImpactBurst({ origin: { x: cTf.position.x, y: 0.15, z: cTf.position.z }, intensity: Math.min(2.2, impactMps * 0.35) });
        }
      }
      impactFx?.step?.(frameDt, 0);
      if (cargoRootGroup) { cargoRootGroup.visible = true; cargoRootGroup.position.copy(phy.cargoPos); cargoRootGroup.quaternion.copy(phy.cargoQuat); }
      const allLegsCut = coupler.getAllLinks().filter((l) => l.id.startsWith('leg_')).every((l) => l.broken);
      if (allLegsCut) (bridge.beamBodyIds || []).forEach((bId) => { bridge.backend.wakeUp(bId); bridge.setBodyDamping(bId, 0.04, 0.35); });
      const hTf = bridge.getTransform('hook_block');
      phy.hookPos?.set(hTf.position.x, hTf.position.y, hTf.position.z);
      syncBeamsVisualFromBridge({ bridge, phy, spreaderRootGroup });
      if (isStsSpreaderBeam(state)) enforceStsRoofContainment({ state, phy });
      syncSeatedCargoVisualWithLiveSuspension({ state, phy, cargoRootGroup, spreaderRootGroup, scene: window.sceneRenderer?.scene });
      syncOogVisualFromBridge({ bridge, cTf, cargoQuat: phy.cargoQuat, oogVisualCenter, activeCargoVisual });
      syncLinksToSimCables({ coupler, rupture, phy, state, hwMeshes, frameDt });
      syncShacklesToLiveAnchors({ phy, state, hwMeshes, jointLinks, attachWorld, cargoRootGroup });
      return true;
    },
    getDiagnostics() {
      return { enabled, mode, eventReason, warmReady: Boolean(warmBridge?.ready), controlling: api.isControlling(), lastSnapshot, rupture: rupture?.getSummary?.() || null, fracture: fracture?.getSummary?.() || null };
    }
  };

  window.SafeLiftUnifiedPhysics = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { ensureToggleBtn(); }, { once: true });
  else setTimeout(() => { ensureToggleBtn(); }, 0);
  return api;
}
