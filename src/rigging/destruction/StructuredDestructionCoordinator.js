// @purpose: Điều phối phá hủy v7.6 theo động năng thực Ek = 0.5*m*v² (Xích văng mắt + Cửa/Hàng tỷ lệ động năng + Vỡ "Cái Bát Vỡ" + OpenTop 4 vách đặc + Bảo vệ sống còn 0 biến mất Container/0 NaN)
import { createSlingRuptureDebrisController } from './SlingRuptureDebrisFx.js';
import { createContainerDoorBurstController } from './ContainerDoorBurstPhysics.js';
import { createWoodenCrateShatterController } from './WoodenCrateShatterPhysics.js';
import { createContainerInteriorCargoSpillController } from './ContainerInteriorCargoSpill.js';
import { createOpenTopRoofBreachController } from './OpenTopRoofBreachPhysics.js';
import { evaluateImpactEnergyTier } from '../../core/ImpactEnergyDamageModel.js';
import { applyDirectionalPlasticImpact } from '../../graphics/DirectionalImpactDentHelper.js';
import { getOrCreateImpactVfxPool } from '../../graphics/vfx/InstancedImpactSmokeAndSparksPool.js';

function ensureCargoFiniteAndVisible(cargoRootGroup, phy, state) {
  if (phy?.cargoPos && (!Number.isFinite(phy.cargoPos.x) || !Number.isFinite(phy.cargoPos.y) || !Number.isFinite(phy.cargoPos.z))) {
    phy.cargoPos.set(0, Math.max(0.5, (Number(state?.H) || 2.591) * 0.5), 0);
    phy.cargoVel?.set?.(0, 0, 0);
  }
  if (cargoRootGroup) {
    cargoRootGroup.visible = true;
    const glb = cargoRootGroup.getObjectByName?.('isoContainerGlbHolder');
    if (glb) glb.visible = true;
  }
}

export function initStructuredDestructionCoordinator({ runtime = null, win = typeof window !== 'undefined' ? window : null } = {}) {
  const getScene = () => win?.sceneRenderer?.scene || null;
  const slingFx = createSlingRuptureDebrisController({ scene: getScene() });
  const doorFx = createContainerDoorBurstController({ scene: getScene() });
  const crateFx = createWoodenCrateShatterController({ scene: getScene() });
  const interiorFx = createContainerInteriorCargoSpillController({ scene: getScene() });
  const openTopFx = createOpenTopRoofBreachController({ scene: getScene() });

  const firedRuptureLinks = new Set();
  let peakAirClearanceM = 0, lastImpactSpeedMps = 0, lastEnergyInfo = null;

  const onSlingRupture = (payload = {}) => {
    const key = String(payload.linkId || `leg_${payload.index ?? 0}`);
    if (firedRuptureLinks.has(key)) return false;
    firedRuptureLinks.add(key);
    const st = runtime?.api?.getState?.() || runtime?.state || win?.__LIFTING_RUNTIME__?.state || {};
    slingFx.onRupture({ ...payload, linkId: key, material: payload.material || st.slingType || 'chain', targetScene: payload.targetScene || getScene() });
    return true;
  };

  const evaluateCargoImpact = ({
    scene = null, cargoRootGroup = null, activeCargoVisual = null,
    state = null, phy = null, impactPos = null, impactSpeedMps = 0, dropHeightM = null, massKg = null, floorY = 0,
    contactImpacts = [], maxCrushForceN = 0
  } = {}) => {
    const sc = scene || getScene();
    const st = state || runtime?.api?.getState?.() || runtime?.state || {};
    const ph = phy || runtime?.api?.getPhy?.() || runtime?.phy || {};
    const root = cargoRootGroup || sc?.getObjectByName?.('Cargo_Payload_Root') || null;
    const effDropH = dropHeightM != null ? Math.max(0, Number(dropHeightM) || 0) : peakAirClearanceM;
    const effSpeed = Math.max(Number(impactSpeedMps) || 0, Math.abs(ph?.cargoVel?.y || 0));
    if (effSpeed > lastImpactSpeedMps) lastImpactSpeedMps = +effSpeed.toFixed(2);
    const mKg = Number(massKg) || Math.max(500, (Number(st?.weight) || 20) * 1000);
    const cPos = impactPos || ph?.cargoPos || { x: 0, y: (Number(st?.H) || 2.5) * 0.5, z: 0 };

    const energyInfo = evaluateImpactEnergyTier({ massKg: mKg, impactSpeedMps: effSpeed, dropHeightM: effDropH, tiltDeg: ph?.tiltDeg || 0 });
    lastEnergyInfo = energyInfo;

    const doorTriggered = doorFx.evaluateImpact({
      cargoRootGroup: root, state: st, cargoQuat: ph?.cargoQuat || null,
      impactSpeedMps: effSpeed, dropHeightM: effDropH, massKg: mKg, floorY,
      groundClearance: ph?.groundClearance ?? 0, targetScene: sc, energyInfo, contactImpacts
    });
    const openTopTriggered = openTopFx.evaluateImpact({
      cargoRootGroup: root, state: st, cargoPos: ph?.cargoPos || cPos, cargoQuat: ph?.cargoQuat || null,
      impactSpeedMps: effSpeed, dropHeightM: effDropH, massKg: mKg, floorY, targetScene: sc, energyInfo
    });
    let flatRackEjected = false;
    if (st?.cargoType === 'flatrack' && st?.oogHasCargo !== false && energyInfo.crateBreach) {
      flatRackEjected = Boolean(win?.__SAFELIFT_FLATRACK_IMPACT__?.(energyInfo.effSpeedMps));
    }
    const crateTriggered = crateFx.evaluateImpact({
      cargoRootGroup: root, activeCargoVisual: activeCargoVisual || root, state: st,
      cargoPos: ph?.cargoPos || cPos, cargoQuat: ph?.cargoQuat || null, cargoVel: ph?.cargoVel || null,
      impactSpeedMps: effSpeed, dropHeightM: effDropH, massKg: mKg, floorY, targetScene: sc, energyInfo,
      maxCrushForceN, contactImpacts
    });
    const dunnageGrp = sc?.getObjectByName?.('Timber_Dunnage') || null;
    if (root && effSpeed >= 0.45) {
      const contactPt = { x: cPos.x || 0, y: Math.max(floorY, (cPos.y || 0) - (Number(st?.H) || 2.5) * 0.48), z: cPos.z || 0 };
      applyDirectionalPlasticImpact({
        scene: sc, targetRoot: root, contactWorldPt: contactPt,
        impulseNormal: { x: 0, y: 1, z: 0 }, tangentialVel: ph?.cargoVel || { x: 0, y: 0, z: 0 },
        massAKg: mKg, normalSpeedMps: effSpeed,
        materialA: st?.cargoType === 'wooden_crate' ? 'wood_crate' : 'sheet_steel',
        materialB: dunnageGrp?.visible ? 'timber_dunnage' : 'concrete_quay',
        dunnageGroup: dunnageGrp
      });
      const vfx = getOrCreateImpactVfxPool(sc);
      if (vfx) {
        const radM = Math.max(0.8, Math.min(3.0, Math.hypot(Number(st?.L) || 6, Number(st?.W) || 2.4) * 0.25));
        vfx.emitDustPlume({ origin: contactPt, radiusM: radM, massKg: mKg, impactSpeedMps: effSpeed, count: mKg >= 10000 ? 44 : 24 });
        if (st?.cargoType !== 'wooden_crate') vfx.emitSparkBurst({ origin: contactPt, count: mKg >= 10000 ? 36 : 18, speedScale: Math.min(2.2, 0.7 + effSpeed * 0.22) });
      }
    }
    ensureCargoFiniteAndVisible(root, ph, st);
    if (doorTriggered || crateTriggered || flatRackEjected || openTopTriggered || energyInfo.tier === 'light') peakAirClearanceM = 0;
    return { doorTriggered, crateTriggered, flatRackEjected, openTopTriggered, energyInfo };
  };

  const onFlatRackOogGroundImpact = (payload = {}) => {
    const ph = runtime?.api?.getPhy?.() || runtime?.phy || {};
    return crateFx.shatterDetachedOogCrate({
      ...payload, cargoPos: payload.cargoPos || ph?.cargoPos || null, cargoQuat: payload.cargoQuat || ph?.cargoQuat || null,
      energyInfo: lastEnergyInfo, targetScene: payload.targetScene || getScene()
    });
  };

  const step = (dt = 1 / 60, { state = null, phy = null, cargoRootGroup = null, activeCargoVisual = null, scene = null } = {}) => {
    const st = state || runtime?.api?.getState?.() || runtime?.state || {};
    const ph = phy || runtime?.api?.getPhy?.() || runtime?.phy || {};
    const sc = scene || getScene();
    const rootNow = cargoRootGroup || sc?.getObjectByName?.('Cargo_Payload_Root') || null;
    ensureCargoFiniteAndVisible(rootNow, ph, st);

    const clr = Number(ph?.groundClearance) || 0;
    const anyBroken = Boolean(Array.isArray(ph?.cables) && ph.cables.some((c) => c?.broken));
    // Track free-fall drop height ONLY when a cable is broken or cargo is in true free-fall (never from controlled intact winch hoist!)
    if (anyBroken || ph?.freeFall) {
      if (clr > peakAirClearanceM) peakAirClearanceM = clr;
    } else if (clr <= 0.12) {
      peakAirClearanceM = 0;
    }
    if (anyBroken && clr <= 0.08 && peakAirClearanceM >= 0.35) {
      const estSpeed = Math.max(Math.abs(ph?.cargoVel?.y || 0), Math.sqrt(2 * 9.81 * peakAirClearanceM));
      evaluateCargoImpact({ scene: sc, cargoRootGroup: rootNow, activeCargoVisual, state: st, phy: ph, impactSpeedMps: estSpeed, dropHeightM: peakAirClearanceM, floorY: 0 });
    }
    slingFx.step(dt, { phy: ph, floorY: 0 });
    doorFx.step(dt, { cargoQuat: ph?.cargoQuat || null, floorY: 0 });
    crateFx.step(dt, { floorY: 0, cargoPos: ph?.cargoPos || null, cargoQuat: ph?.cargoQuat || null, state: st });
    openTopFx.step(dt, { floorY: 0, cargoPos: ph?.cargoPos || null, cargoQuat: ph?.cargoQuat || null, state: st });
    const doorDiag = doorFx.getDiagnostics();
    interiorFx.step(dt, {
      cargoRootGroup: rootNow, cargoQuat: ph?.cargoQuat || null, state: st,
      maxDoorAngleDeg: doorDiag.maxDoorAngleDeg, latchesBreached: doorDiag.burst,
      groundClearance: Number(ph?.groundClearance) || 0, floorY: 0, targetScene: sc, energyInfo: lastEnergyInfo
    });
    getOrCreateImpactVfxPool(sc)?.step(dt, null, 0);
  };

  const reset = (cargoRootGroup = null) => {
    const root = cargoRootGroup || getScene()?.getObjectByName?.('Cargo_Payload_Root') || null;
    firedRuptureLinks.clear(); peakAirClearanceM = 0; lastImpactSpeedMps = 0; lastEnergyInfo = null;
    slingFx.reset(); doorFx.reset(root); crateFx.reset(); interiorFx.reset(root); openTopFx.reset();
    getOrCreateImpactVfxPool(getScene())?.reset();
    if (root) { root.visible = true; const glb = root.getObjectByName?.('isoContainerGlbHolder'); if (glb) glb.visible = true; }
  };

  const getDiagnostics = () => ({
    peakAirClearanceM: +peakAirClearanceM.toFixed(3),
    lastImpactSpeedMps,
    lastEnergy: lastEnergyInfo,
    sling: slingFx.getDiagnostics(),
    doors: doorFx.getDiagnostics(),
    crate: crateFx.getDiagnostics(),
    interior: interiorFx.getDiagnostics(),
    openTop: openTopFx.getDiagnostics()
  });

  const isCrateShattered = () => Boolean(crateFx.getDiagnostics().shattered);
  const api = { onSlingRupture, evaluateCargoImpact, onFlatRackOogGroundImpact, step, reset, getDiagnostics, isCrateShattered };
  if (win) win.SafeLiftDestructionFx = api;
  return api;
}
