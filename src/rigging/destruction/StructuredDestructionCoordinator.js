// @purpose: Điều phối 3 module phá hủy có cấu trúc v7.3B (Xích văng mắt + Bung cửa Container + Vỡ thùng gỗ), chống gọi trùng & dọn sạch 100% VRAM khi Reset
import { createSlingRuptureDebrisController } from './SlingRuptureDebrisFx.js';
import { createContainerDoorBurstController } from './ContainerDoorBurstPhysics.js';
import { createWoodenCrateShatterController } from './WoodenCrateShatterPhysics.js';

export function initStructuredDestructionCoordinator({ runtime = null, win = typeof window !== 'undefined' ? window : null } = {}) {
  const getScene = () => win?.sceneRenderer?.scene || null;
  const slingFx = createSlingRuptureDebrisController({ scene: getScene() });
  const doorFx = createContainerDoorBurstController({ scene: getScene() });
  const crateFx = createWoodenCrateShatterController({ scene: getScene() });

  const firedRuptureLinks = new Set();
  let peakAirClearanceM = 0;
  let lastImpactSpeedMps = 0;

  const onSlingRupture = (payload = {}) => {
    const key = String(payload.linkId || `leg_${payload.index ?? 0}`);
    if (firedRuptureLinks.has(key)) return false;
    firedRuptureLinks.add(key);
    const st = runtime?.api?.getState?.() || runtime?.state || win?.__LIFTING_RUNTIME__?.state || {};
    const material = payload.material || st.slingType || 'chain';
    slingFx.onRupture({
      ...payload,
      linkId: key,
      material,
      targetScene: payload.targetScene || getScene()
    });
    return true;
  };

  const evaluateCargoImpact = ({
    scene = null, cargoRootGroup = null, activeCargoVisual = null,
    state = null, phy = null, impactPos = null, impactSpeedMps = 0, massKg = null, floorY = 0
  } = {}) => {
    const sc = scene || getScene();
    const st = state || runtime?.api?.getState?.() || runtime?.state || {};
    const ph = phy || runtime?.api?.getPhy?.() || runtime?.phy || {};
    const root = cargoRootGroup || sc?.getObjectByName?.('Cargo_Payload_Root') || null;
    const dropHeightM = peakAirClearanceM;
    const effSpeed = Math.max(Number(impactSpeedMps) || 0, Math.abs(ph?.cargoVel?.y || 0));
    if (effSpeed > lastImpactSpeedMps) lastImpactSpeedMps = +effSpeed.toFixed(2);
    const mKg = Number(massKg) || Math.max(500, (Number(st?.weight) || 20) * 1000);
    const cPos = impactPos || ph?.cargoPos || { x: 0, y: (Number(st?.H) || 2.5) * 0.5, z: 0 };

    const doorTriggered = doorFx.evaluateImpact({
      cargoRootGroup: root,
      impactSpeedMps: effSpeed,
      dropHeightM,
      massKg: mKg,
      impactPos: cPos,
      targetScene: sc
    });
    const crateTriggered = crateFx.evaluateImpact({
      cargoRootGroup: root,
      activeCargoVisual: activeCargoVisual || root,
      state: st,
      cargoPos: ph?.cargoPos || cPos,
      cargoQuat: ph?.cargoQuat || null,
      cargoVel: ph?.cargoVel || null,
      impactSpeedMps: effSpeed,
      dropHeightM,
      floorY,
      targetScene: sc
    });
    if (doorTriggered || crateTriggered) peakAirClearanceM = 0;
    return { doorTriggered, crateTriggered };
  };

  const step = (dt = 1 / 60, { state = null, phy = null, cargoRootGroup = null, activeCargoVisual = null, scene = null } = {}) => {
    const st = state || runtime?.api?.getState?.() || runtime?.state || {};
    const ph = phy || runtime?.api?.getPhy?.() || runtime?.phy || {};
    const sc = scene || getScene();
    const clr = Number(ph?.groundClearance) || 0;
    const anyBroken = Boolean(Array.isArray(ph?.cables) && ph.cables.some((c) => c?.broken));
    if (clr > peakAirClearanceM) peakAirClearanceM = clr;
    // Detect rapid free-fall landing even if velocity was clamped in the same substep
    if (anyBroken && clr <= 0.08 && peakAirClearanceM >= 1.2) {
      const estSpeed = Math.max(Math.abs(ph?.cargoVel?.y || 0), Math.sqrt(2 * 9.81 * peakAirClearanceM));
      evaluateCargoImpact({ scene: sc, cargoRootGroup, activeCargoVisual, state: st, phy: ph, impactSpeedMps: estSpeed, floorY: 0 });
    }
    slingFx.step(dt, { phy: ph, floorY: 0 });
    doorFx.step(dt, { cargoQuat: ph?.cargoQuat || null, floorY: 0 });
    crateFx.step(dt, { floorY: 0 });
  };

  const reset = (cargoRootGroup = null) => {
    const root = cargoRootGroup || getScene()?.getObjectByName?.('Cargo_Payload_Root') || null;
    firedRuptureLinks.clear();
    peakAirClearanceM = 0;
    lastImpactSpeedMps = 0;
    slingFx.reset();
    doorFx.reset(root);
    crateFx.reset();
  };

  const getDiagnostics = () => ({
    peakAirClearanceM: +peakAirClearanceM.toFixed(3),
    lastImpactSpeedMps,
    sling: slingFx.getDiagnostics(),
    doors: doorFx.getDiagnostics(),
    crate: crateFx.getDiagnostics()
  });

  const isCrateShattered = () => Boolean(crateFx.getDiagnostics().shattered);
  const api = { onSlingRupture, evaluateCargoImpact, step, reset, getDiagnostics, isCrateShattered };
  if (win) win.SafeLiftDestructionFx = api;
  return api;
}
